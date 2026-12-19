import { spawn } from 'node:child_process';
import { existsSync, watch } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';

const reportFile=resolve('data/ui-audit.json');
const browsers=[process.env.ART_UI_BROWSER,
  ...[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean)
    .flatMap(dir=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(path=>join(dir,path))),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'];

async function until(task,description,timeout=7000) {
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline){
    const result=await task();
    if(result)return result;
    await delay(80);
  }
  throw new Error(description);
}

function launch(file,args,env) {
  const child=spawn(file,args,{env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  let output='';
  for(const stream of [child.stdout,child.stderr])stream.setEncoding('utf8').on('data',chunk=>{output+=chunk;});
  const finished=new Promise(resolve=>{
    child.once('error',error=>resolve({code:1,output:error.message}));
    child.once('close',code=>resolve({code,output}));
  });
  return {child,finished,output:()=>output};
}

async function openBrowser(profile) {
  const binary=browsers.find(path=>path&&existsSync(path));
  if(!binary)throw new Error('Cần Chrome hoặc Edge. Có thể đặt ART_UI_BROWSER thành đường dẫn trình duyệt.');
  const chrome=launch(binary,['--headless=new','--remote-debugging-port=0','--no-first-run','--disable-background-networking',
    '--disable-default-apps','--disable-extensions','--user-data-dir='+profile,'about:blank']);
  try {
    const port=await until(async()=>{
      try{return (await readFile(join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{return null;}
    },'Chrome không khởi động được. '+chrome.output());
    const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    const ws=new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
    const messages=new Map();
    let next=0;
    ws.onmessage=({data})=>{
      const message=JSON.parse(data);
      messages.get(message.id)?.(message);
    };
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      const id=++next;
      const timer=setTimeout(()=>{messages.delete(id);reject(new Error('Chrome không trả lời '+method));},7000);
      messages.set(id,reply=>{
        clearTimeout(timer);messages.delete(id);
        if(reply.error)reject(new Error(reply.error.message));
        else resolve(reply.result);
      });
      ws.send(JSON.stringify({id,method,params}));
    });
    const run=async (fn,...args)=>{
      const {result,exceptionDetails}=await send('Runtime.evaluate',{
        expression:`(${fn})(...${JSON.stringify(args)})`,returnByValue:true,awaitPromise:true,
      });
      if(exceptionDetails)throw new Error(exceptionDetails.exception?.description||exceptionDetails.text);
      return result.value;
    };
    const close=async()=>{
      ws.close();chrome.child.kill();await chrome.finished;
    };
    return {send,run,close};
  } catch(error){chrome.child.kill();await chrome.finished;throw error;}
}

function separatedMarkers(selector,count) {
  const buttons=[...document.querySelectorAll(selector+' .review-marker-number')];
  if(buttons.length!==count)return false;
  const boxes=buttons.map(button=>button.getBoundingClientRect());
  return boxes.every((box,i)=>box.width>=44&&box.height>=44&&
    buttons[i].contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))&&
    boxes.slice(0,i).every(other=>other.right<=box.left||box.right<=other.left||
      other.bottom<=box.top||box.bottom<=other.top));
}

function inspectPage(expectedTheme,expectsMobile,isReview) {
  const issues=[];
  const shown=element=>Boolean(element?.getClientRects().length);
  const main=document.querySelector('main');
  if(document.documentElement.scrollWidth>innerWidth+1||main.scrollWidth>main.clientWidth+1)issues.push('Nội dung tràn ngang');
  if(document.querySelectorAll('main h1').length!==1)issues.push('Màn hình cần một tiêu đề chính');
  const navigation=document.querySelector(expectsMobile?'.mobile-nav':'.sidebar nav');
  if(!isReview&&(!shown(navigation)||navigation.querySelectorAll('[aria-current="page"]').length!==1))issues.push('Điều hướng thiếu mục hiện tại');
  if(expectsMobile&&shown(navigation)&&navigation.getBoundingClientRect().bottom>innerHeight+1)issues.push('Thanh điều hướng nằm ngoài màn hình');
  if(document.documentElement.dataset.theme!==expectedTheme||document.querySelector('meta[name="theme-color"]')?.content!==(expectedTheme==='light'?'#ffffff':'#282828'))issues.push('Màu thanh trình duyệt lệch giao diện');
  for(const control of main.querySelectorAll('button,a[href],select,input:not([type=hidden]),textarea,summary')){
    if(!shown(control))continue;
    if(!(control.getAttribute('aria-label')||control.getAttribute('aria-labelledby')||control.textContent.trim()||control.labels?.length||control.title))issues.push('Điều khiển thiếu tên '+(control.className||control.tagName));
  }
  for(const image of main.querySelectorAll('img')){
    if(shown(image)&&image.getBoundingClientRect().top<innerHeight&&image.complete&&!image.naturalWidth)issues.push('Ảnh hiển thị bị lỗi');
  }
  if(isReview){
    const desktop=innerWidth>880&&!matchMedia('(max-width:960px) and (max-height:500px) and (pointer:coarse)').matches;
    if(!shown(document.querySelector('.review-actions .primary')))issues.push('Thiếu nút quyết định');
    if(desktop!==shown(main.querySelector('.review-strip'))||desktop===shown(main.querySelector('.review-switch')))issues.push('Chưa chuyển bố cục danh sách art');
    if(desktop&&!shown(main.querySelector('.review-strip [aria-current=true]')))issues.push('Thiếu artwork đang chọn');
  }
  const markers=[...main.querySelectorAll('.review-marker-number')].filter(shown);
  if(markers.length){
    if(!shown(main.querySelector('.review-marker-hint')))issues.push('Vùng đánh số thiếu hướng dẫn bấm để xem góp ý');
    if(markers.some(marker=>marker.offsetWidth<44||marker.offsetHeight<44))issues.push('Vùng bấm số góp ý nhỏ hơn 44 px');
  }
  const rgb=value=>value?.match(/^[\s]*rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
  const lightness=rgb=>rgb.map(value=>value/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4)
    .reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
  for(const element of main.querySelectorAll('.page-intro p,.badge,.review-pane-tabs [aria-pressed="true"]')){
    if(!shown(element))continue;
    const foreground=rgb(getComputedStyle(element).color);
    let node=element,background;
    while(node&&!background){
      background=rgb(getComputedStyle(node).backgroundColor);
      node=node.parentElement;
    }
    if(!foreground||!background)continue;
    const [first,last]=[lightness(foreground),lightness(background)].sort((a,b)=>b-a);
    const ratio=(first+.05)/(last+.05);
    if(ratio<4.5)issues.push(`Tương phản ${ratio.toFixed(2)}:1 · ${element.textContent.trim().slice(0,75)}`);
  }
  return [...new Set(issues)];
}

async function audit() {
  const issues=[];
  let screens=0;
  const scratch=await mkdtemp(join(tmpdir(),'art-studio-ui-'));
  const env={...process.env,ART_DATA_DIR:join(scratch,'workspace'),ART_STUDIO_LOAD_ENV:'0',OPENAI_API_KEY:'',PORT:'0'};
  const server=launch(process.execPath,['scripts/local.mjs'],env);
  let browser;
  try {
    const base=await until(()=>server.output().match(/Art Studio: (http:\/\/127\.0\.0\.1:\d+)/)?.[1],
      'Máy chủ thử nghiệm không khởi động được.',12000);
    const seeded=await launch(process.execPath,['scripts/demo.mjs'],{...env,ART_STUDIO_URL:base}).finished;
    if(seeded.code!==0)throw new Error(seeded.output);
    const api=base+'/api/studio';
    const data=await (await fetch(api)).json();
    const archived=data.assets.find(item=>item.name==='Bình mana Lam Nguyệt');
    const review=data.reviews.find(item=>item.findings.some(finding=>finding.region));
    if(!archived||!review)throw new Error('Dữ liệu demo thiếu artwork hoặc góp ý để kiểm tra.');
    const conciseFinding=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      action:'review',id:review.assetId,regionId:review.region?.id,criterion:review.criterion,
      finding:{category:'fix',outcome:'Cần xem lại',observation:'Dòng giá đứng sát biểu tượng vật phẩm trong hàng có tên “Phần thưởng tích lũy trong chuyến tham quan thành phố”.',
        action:'Đưa giá mua sang cạnh nút và tách số lượng nhận xuống hàng dưới.',verify:'Đọc lại ở chiều rộng 390 px.'},
    })});
    if(!conciseFinding.ok)throw new Error('Không tạo được góp ý để kiểm tra phần tóm tắt.');
    const conciseReview=await conciseFinding.json();
    const conciseId='finding-'+conciseReview.findings[0].id;
    const secondFinding={...conciseReview.findings[0],id:conciseReview.id+'-second',category:'suggestion',
      region:{id:conciseReview.id+'-region',kind:'UI thuần',label:'Nhãn vật phẩm',x:.48,y:.2,w:.3,h:.18},
      observation:'Nhãn và số lượng nằm sát nhau.',action:'Tách hai dòng bằng khoảng trống nhỏ.'};
    // Two clusters with identical and near-identical corners, as on the Xu icon.
    const positions=[[.07,.12,.88,.87],[.21,.24,.49,.54],[.08,.14,.86,.84],[.07,.12,.88,.87],[.22,.26,.47,.52]];
    const findings=positions.map(([x,y,w,h],i)=>{
      const original=i===0?conciseReview.findings[0]:secondFinding;
      return {...original,id:i<2?original.id:conciseReview.id+'-'+i,region:{...original.region,x,y,w,h}};
    });
    const fixture={...conciseReview,origin:'AI',model:'Model kiểm thử',findings};
    const fixtureDb=new DatabaseSync(join(env.ART_DATA_DIR,'studio.sqlite'));
    try{fixtureDb.prepare('UPDATE reviews SET payload=? WHERE id=?').run(JSON.stringify(fixture),fixture.id);}
    finally{fixtureDb.close();}
    const trash=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'trashArtwork',groupIds:[archived.groupId]})});
    if(!trash.ok)throw new Error('Không tạo được trạng thái Thùng rác để thử.');
    browser=await openBrowser(join(scratch,'browser'));
    const {send,run}=browser;
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    const sizes=[[1440,900,false],[1024,768,false],[768,900,false],[390,844,true],[320,700,true],[932,430,true]];
    const screensToCheck=['assets','queue','approved','library','trash','review'];
    const open=async(section,theme)=>{
      const path=section==='review'?`/?asset=${review.assetId}`:section==='assets'?'/':`/?view=${section}`;
      const url=base+path;
      await send('Page.navigate',{url});
      await until(()=>run((url,testSection)=>location.href===url&&!!document.querySelector('main h1')&&
        (testSection==='review'?!!document.querySelector('.art-canvas img'):
          testSection==='trash'?!!document.querySelector('.trash-list .history-item'):!!document.querySelector('.screen-pagination')),url,section),'Màn không tải được '+section);
      await run(theme=>{
        if(document.documentElement.dataset.theme!==theme)document.querySelector('.theme-button').click();
      },theme);
      await until(()=>run(theme=>document.documentElement.dataset.theme===theme,theme),'Không đổi được bảng màu');
      await until(()=>run(()=>[...document.querySelectorAll('main img')].every(img=>!img.getClientRects().length||img.getBoundingClientRect().top>=innerHeight||img.complete)),'Ảnh trong màn hình chưa tải xong');
    };
    for(const [width,height,mobile] of sizes){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
      await send('Emulation.setTouchEmulationEnabled',{enabled:mobile});
      for(const section of screensToCheck){
        for(const theme of ['dark','light']){
          const label=`${section} · ${width}×${height} · ${theme}`;
          try{
            await open(section,theme);
            const result=await run(inspectPage,theme,mobile,section==='review');
            issues.push(...result.map(issue=>`${label} · ${issue}`));
          }catch(error){issues.push(`${label} · ${error.message}`);}
          screens++;
        }
      }
    }
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await open('review','dark');
    for(const [action,zoom] of [['Thu nhỏ',75],['Thu nhỏ',50],['Vừa khung',100]]){
      await run(action=>{
        document.querySelector('.review-art button[aria-label="'+action+'"]').click();
        return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));
      },action);
      await until(()=>run(zoom=>{
        const strip=document.querySelector('.review-art .review-marker-strip');
        return document.querySelector('.review-tools').textContent.includes(zoom+'%')&&
          (zoom===75||Boolean(strip)===(zoom===50));
      },zoom),'Vị trí số góp ý chưa cập nhật ở mức '+zoom+'%');
      await until(()=>run(separatedMarkers,'.review-art',findings.length+1),'Các số góp ý chồng lên nhau hoặc khó bấm sau thao tác '+action);
    }
    const marker=await until(()=>run(()=>{
      const button=document.querySelector('.review-marker-number');
      const hint=button&&document.getElementById(button.getAttribute('aria-describedby'));
      if(!hint?.getClientRects().length||button.offsetHeight<44||button.offsetWidth<44)return null;
      button.scrollIntoView({block:'nearest'});
      const box=button.getBoundingClientRect();
      return {x:box.left+box.width/2,y:box.top+box.height/2};
    }),'Không tìm thấy số góp ý có hướng dẫn và vùng chạm phù hợp');
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[marker]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await until(()=>run(()=>document.querySelector('.review-marker-number[aria-pressed="true"]')&&
      !!document.querySelector('.review-image-finding button')),'Chạm vào số trên ảnh không mở góp ý');
    await send('Network.enable');
    await send('Network.setCacheDisabled',{cacheDisabled:true});
    await send('Network.emulateNetworkConditions',{offline:false,latency:180,downloadThroughput:200_000,uploadThroughput:90_000});
    for(const [width,height,mobile] of [sizes[0],sizes[3]]){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
      for(const theme of ['dark','light']){
        await open('review',theme);
        await run(id=>{
          [...document.querySelectorAll('.review-pane-tabs button')].find(button=>button.textContent.startsWith('Góp ý'))?.click();
          document.getElementById(id)?.querySelector('.finding-target[aria-expanded=false]')?.click();
        },conciseId);
        await until(()=>run(id=>{
          const card=document.getElementById(id);
          const list=card?.querySelector('.finding-summary');
          return list?.getClientRects().length&&list.children.length===2&&list.scrollWidth<=list.clientWidth&&
            !card.querySelector('.finding-evidence').open;
        },conciseId),`Tóm tắt góp ý chưa gọn hoặc tràn ngang · ${width}px · ${theme}`);
        await run(id=>document.getElementById(id).querySelector('.finding-evidence summary').click(),conciseId);
        await until(()=>run(id=>document.getElementById(id).querySelector('.finding-evidence[open]')?.textContent.includes('Đọc lại ở chiều rộng 390 px.'),conciseId),
          'Mở căn cứ chưa hiện cách kiểm tra lại');
        await run(()=>[...document.querySelectorAll('.detail-tabs button')].find(button=>button.textContent.includes('Xem kết quả AI'))?.click());
        await until(()=>run((id,mobile)=>{
          const dialog=document.querySelector('.review-result-dialog[open]');
          const picture=dialog?.querySelector('.review-result-artwork');
          const card=document.getElementById('result-'+id);
          if(!picture?.querySelector('img')?.naturalWidth||!card?.querySelector('.finding-summary'))return false;
          const art=picture.getBoundingClientRect();
          const note=card.getBoundingClientRect();
          return (mobile?art.bottom<=note.top:art.right<=note.left)&&
            dialog.querySelectorAll('.review-marker-number').length===5&&
            !document.querySelector('.review-art .compare-reference, .review-reference-options');
        },conciseId,mobile),`Ảnh và góp ý chưa bố trí đúng · ${width}px · ${theme}`);
        await until(()=>run(separatedMarkers,'.review-result-artwork',findings.length),`Vùng bấm góp ý bị che · ${width}px · ${theme}`);
        await run(id=>document.getElementById('result-finding-'+id)?.querySelector('.finding-target')?.click(),secondFinding.id);
        await until(()=>run(id=>{
          const dialog=document.querySelector('.review-result-dialog[open]');
          const selected=dialog?.querySelector('.review-marker-number[aria-pressed=true]');
          const card=document.getElementById('result-finding-'+id);
          return selected&&card?.querySelector('.finding-summary')&&selected.textContent===card.querySelector('.review-number')?.textContent;
        },secondFinding.id),'Chọn góp ý chưa làm nổi đúng vùng ảnh');
        await run(()=>document.querySelector('.review-result-dialog .review-marker-number[aria-pressed=false]')?.click());
        await until(()=>run(id=>document.querySelector('.review-result-dialog[open]')&&
          document.activeElement.closest('article')?.id==='result-'+id&&!!document.getElementById('result-'+id)?.querySelector('.finding-summary'),conciseId),
          'Chọn vùng trên ảnh chưa mở đúng góp ý');
        await run(()=>document.querySelector('.review-result-dialog .dialog-head button')?.click());
        screens++;
      }
    }
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    const click=selector=>run(selector=>document.querySelector(selector)?.click(),selector);
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:820,deviceScaleFactor:1,mobile:false});
    await open('review','light');
    await click('.mark-toggle');
    await until(()=>run(()=>!document.querySelector('.review-art .review-marker-number')),'Ẩn đánh dấu chưa ẩn hết số');
    await click('.mark-toggle');
    await until(()=>run(()=>!!document.querySelector('.review-art .review-marker-number')),'Chưa khôi phục các số');
    await run(id=>{
      for(const b of document.querySelectorAll('.review-pane .ticket-check input:checked'))b.click();
      document.getElementById(id).querySelector('.ticket-check input').click();
    },conciseId);
    await until(()=>run(()=>document.querySelector('.review-actions .primary').textContent.includes('Yêu cầu sửa (1)')),'Số mục trên phiếu chưa đúng');
    await click('.review-actions .primary');
    await until(()=>run(()=>document.querySelectorAll('dialog[open] .ticket-line').length===1&&
      !!document.querySelector('.ticket-line .region-detail')),'Thiếu vùng ảnh trên phiếu sửa');
    await click('dialog[open] .dialog-actions .primary');
    await until(()=>run(()=>document.querySelector('.review-actions .primary')?.textContent.includes('Xem phiếu (1)')),'Chưa lưu được phiếu sửa');
    await open('queue','light');
    await until(()=>run(()=>document.querySelectorAll('.queue-entry .queue-finding-kind').length===1&&document.querySelector('.queue-entry .queue-finding-kind').closest('button').textContent.includes('Đưa giá mua')),
      'Danh sách sửa không khớp với phiếu đã chọn');
    await click('.queue-entry:has(.queue-finding-kind)');
    await until(()=>run(id=>document.getElementById(id)?.querySelector('.ticket-check input')?.checked&&
      !!document.getElementById(id)?.querySelector('.region-detail'),conciseId),'Mở lại phiếu chưa chọn đúng vùng');
    screens+=3;
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await open('assets','dark');
    await run(()=>{
      const more=document.querySelector('.mobile-nav [aria-haspopup="dialog"]');
      more.focus();more.click();
    });
    await until(()=>run(()=>!!document.querySelector('dialog[open] .mobile-more-links')),'Menu Thêm không mở');
    await click('.mobile-more-links button:last-child');
    await until(()=>run(()=>!!document.querySelector('dialog[open] .guide')),'Hướng dẫn không mở');
    await click('dialog[open] .dialog-head button');
    await until(()=>run(()=>document.activeElement.matches('.mobile-nav [aria-haspopup="dialog"]')),'Đóng hướng dẫn không trả tiêu điểm về nút Thêm');
    await send('Network.setBlockedURLs',{urls:[api]});
    await send('Page.reload');
    await until(()=>run(()=>!!document.querySelector('.workspace-load-error button')),'Mất kết nối không hiện nút Thử lại');
    await send('Network.setBlockedURLs',{urls:[]});
    await click('.workspace-load-error button');
    await until(()=>run(()=>!!document.querySelector('main .asset-card')&&!document.querySelector('.workspace-load-error')),'Thử lại không phục hồi Kho artwork');

    // Exercise the local collection with isolated files, including a shared transcript.
    const source=join(scratch,'sources');
    for(const path of ['Screen_game','UI_UX','Character','Icon','Background','Text/Ho_ca','Icon/_Tham_khao','Icon/Mau_AI'])await mkdir(join(source,path),{recursive:true});
    const sample=await (await fetch(base+'/api/images/'+review.assetId)).arrayBuffer();
    for(const path of ['Screen_game/1.png','Screen_game/2.png','Icon/Mau_AI/3.png','Icon/_Tham_khao/4.png','Icon/5.png'])await writeFile(join(source,path),new Uint8Array(sample));
    const longName='Túi đồ và hồ cá '.repeat(9);
    await writeFile(join(source,'Text/Ho_ca/tap.txt'),longName+'\nNguồn: 1.png\nMàn hai\nNguồn: 2.png\nNhận quà');
    const scan=await launch(process.execPath,['scripts/ica-scan.mjs',source],env).finished;
    if(scan.code!==0)throw Error(scan.output);
    const collection=await (await fetch(base+'/api/ica')).json();
    const {items}=collection;
    if(items.length!==5||items.filter(x=>x.source==='game').length!==3||items.filter(x=>x.doc===0).length!==2||collection.notes.length)throw Error('Sai nhóm tư liệu hoặc bản chữ I_Ca');
    if((await fetch(base+'/api/ica?image=unknown')).status!==400)throw Error('Mã ảnh I_Ca không hợp lệ');
    collection.notes=[{title:longName,tag:'Kiểm tra',area:'Hồ cá',observation:longName,action:'Đọc lại',anchors:[{id:items[0].id,label:'Ảnh 1',box:[20,50,50,20]}]}];
    await writeFile(join(env.ART_DATA_DIR,'ica-audit/catalog.json'),JSON.stringify(collection));
    await send('Network.setCacheDisabled',{cacheDisabled:true});
    await send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:2500000,uploadThroughput:500000});
    await send('Page.navigate',{url:base+'/?ica=1'});
    await until(()=>run(()=>!!document.querySelector('.ica-focus')),'Thiếu vùng xem trước I_Ca');
    for(const [width,height,mobile] of [[1280,800,false],[320,700,true]]){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
      for(const theme of ['light','dark']){
        await run(t=>{if(document.documentElement.dataset.theme!==t)document.querySelector('.theme-button').click();},theme);
        await until(()=>run(t=>document.documentElement.dataset.theme===t,theme),'Sai màu I_Ca');
        const fit=()=>run(()=>[document.documentElement,...document.querySelectorAll('.ica-board,.ica-case,.ica-controls,.ica-detail,.ica-grid')].every(el=>el.scrollWidth<=el.clientWidth+1));
        if(!await fit())issues.push('Tràn ngang I_Ca · '+width+' '+theme);
        await click('.ica-heading button');
        await until(()=>run(()=>document.querySelector('.ica-crop img')?.naturalWidth),'Lỗi phóng vùng I_Ca');
        await click('.ica-board nav button:nth-child(2)');
        await click('.ica-grid button');
        await until(()=>run(()=>document.querySelector('.ica-copy')?.textContent.includes('Nhận quà')),'Thiếu bản chữ I_Ca');
        if(!await fit())issues.push('Tràn chi tiết I_Ca · '+width+' '+theme);
        await click('dialog[open] .dialog-head button');
        await click('.ica-board nav button:nth-child(3)');
        await until(()=>run(()=>!!document.querySelector('.ica-grid p')),'Thiếu trạng thái rỗng I_Ca');
        await click('.ica-board nav button:first-child');
        await click('.ica-heading button');
        screens+=4;
      }
    }
  }catch(error){issues.push(error.message);}
  finally{
    try{await browser?.close();}finally{
      server.child.kill();await server.finished;
      if(dirname(resolve(scratch))===resolve(tmpdir()))await rm(scratch,{recursive:true,force:true,maxRetries:8,retryDelay:150});
    }
  }
  return {checkedAt:new Date().toISOString(),screens,passed:issues.length===0,issues};
}

async function check() {
  const report=await audit();
  await mkdir(dirname(reportFile),{recursive:true});
  const pendingFile=reportFile+'.'+process.pid+'.tmp';
  await writeFile(pendingFile,JSON.stringify(report,null,2)+'\n');
  await rename(pendingFile,reportFile);
  console.log(`[${report.checkedAt}] UI ${report.passed?'đạt':'có lỗi'} · ${report.screens} trạng thái · ${report.issues.length} lỗi`);
  for(const issue of report.issues)console.error(issue);
  return report.passed;
}

if(process.argv.includes('--watch')){
  let running=false,dirty=false,timer;
  async function runNext(){
    if(running)return;
    running=true;
    try{
      while(dirty){
        dirty=false;
        await check();
      }
    }catch(error){console.error(error);}
    finally{running=false;}
  }
  function enqueue(){clearTimeout(timer);timer=setTimeout(()=>{dirty=true;void runNext();},500);}
  for(const dir of ['app','lib'])watch(dir,{recursive:true},enqueue);
  watch('scripts',(_event,file)=>{if(!file||file==='local.mjs'||file==='demo.mjs')enqueue();});
  console.log('Đang theo dõi thay đổi UI của Art Studio.');
  enqueue();
}else{
  process.exitCode=await check()?0:1;
}
