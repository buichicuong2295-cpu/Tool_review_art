import { spawn } from 'node:child_process';
import { existsSync, watch } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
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
    await open('assets','dark');
    const click=selector=>run(selector=>document.querySelector(selector)?.click(),selector);
    await run(()=>{
      const more=document.querySelector('.mobile-nav [aria-haspopup="dialog"]');
      more.focus();more.click();
    });
    await until(()=>run(()=>!!document.querySelector('dialog[open] .mobile-more-links')),'Menu Thêm không mở');
    await click('.mobile-more-links button:last-child');
    await until(()=>run(()=>!!document.querySelector('dialog[open] .guide')),'Hướng dẫn không mở');
    await click('dialog[open] .dialog-head button');
    await until(()=>run(()=>document.activeElement.matches('.mobile-nav [aria-haspopup="dialog"]')),'Đóng hướng dẫn không trả tiêu điểm về nút Thêm');
    await send('Network.enable');
    await send('Network.setBlockedURLs',{urls:[api]});
    await send('Page.reload');
    await until(()=>run(()=>!!document.querySelector('.workspace-load-error button')),'Mất kết nối không hiện nút Thử lại');
    await send('Network.setBlockedURLs',{urls:[]});
    await click('.workspace-load-error button');
    await until(()=>run(()=>!!document.querySelector('main .asset-card')&&!document.querySelector('.workspace-load-error')),'Thử lại không phục hồi Kho artwork');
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
