import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { shopImage, uiImage } from '../scripts/demo.mjs';

async function availablePort(){
  const socket=createServer().listen(0,'127.0.0.1');
  await once(socket,'listening');
  const {port}=socket.address();
  socket.close();
  await once(socket,'close');
  return port;
}
const stub=`
const realFetch=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  if(url!=='https://api.openai.com/v1/responses')return realFetch(url,options);
  const body=JSON.parse(options.body);
  const content=body.input[0].content;
  const meta=JSON.parse(content[0].text);
  const name=body.text.format.name;
  if(meta.ghi_chú==='MOCK_API_429')return new Response('{}',{status:429});
  if(['MOCK_KNOWLEDGE_ON','MOCK_KNOWLEDGE_OFF'].includes(meta.ghi_chú)){
    const included=content.some(x=>x.type==='input_text'&&x.text.includes('Giữ nhãn cùng hàng theo quy tắc kiểm thử.'));
    if(included!==(meta.ghi_chú==='MOCK_KNOWLEDGE_ON'))return new Response('{}',{status:400});
  }
  if(meta.ghi_chú==='MOCK_PROJECT_KNOWLEDGE'){
    const memory=content.find(x=>x.type==='input_text'&&x.text.startsWith('{"kinh_nghiệm_từ_team":'));
    const entries=memory&&JSON.parse(memory.text).kinh_nghiệm_từ_team;
    if(entries?.length!==4||entries[0].title!=='Định hướng kiểm thử'||entries[0].projectWide!==true)return new Response('{}',{status:400});
  }
  if(body.store!==false||body.model!=='gpt-5.4-mini'||!content.some(x=>x.type==='input_image'))return new Response('{}',{status:400});
  if(name==='art_finding_demo'){
    if(!meta.thay_đổi_đề_xuất||!body.text.format.schema.properties.plan)return new Response('{}',{status:400});
    const value=meta.thay_đổi_đề_xuất.startsWith('Đổi màu')
      ? {plan:null,reason:'Đổi màu cần công cụ chỉnh ảnh.'}
      : {plan:{label:'Nút Nhận',source:{x:.3,y:.8,w:.4,h:.08},
        target:{x:.3,y:meta.thay_đổi_đề_xuất==='MOCK_DEMO_OUTSIDE'?1.2:.7,w:.4,h:.08},
        alignment:meta.thay_đổi_đề_xuất==='MOCK_DEMO_ALIGN'?{anchor:{x:.2,y:.4,w:.6,h:.22},axis:.48,gap:null}:null,
        shape:'rounded',note:'Căn theo khung thưởng.'},reason:''};
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]});
  }
  const hasDirection=body.instructions.includes('Game Art Director');
  const hasUiFocus=body.instructions.includes('thứ tự chú ý của chữ');
  const hasCharacterFocus=body.instructions.includes('khả năng nhận diện nhân vật');
  const regionKind=meta.vùng_chọn?.kind;
  const subject=regionKind&&regionKind!=='Chưa phân loại'?regionKind:meta.loại_ảnh;
  const standalone=['Icon','Nhân vật','Art Effect'].includes(subject);
  const contextual=['UI thuần','UI có nhân vật','Background','Font / Text'].includes(subject);
  const hasScreenshot=content.some(x=>x.type==='input_text'&&x.text.startsWith('Screenshot ngữ cảnh'));
  if(['art_review','art_comparison'].includes(name)&&(
    body.instructions.includes('Chỉ đánh giá artwork hoặc vùng đã tách của chính nó')!==standalone||
    body.instructions.includes('Xem artwork trong bố cục, nền hoặc vị trí sử dụng')!==contextual||
    (standalone&&(meta.có_screenshot_trong_game||hasScreenshot))||
    (meta.ghi_chú==='MOCK_SCREEN_CONTEXT'&&hasScreenshot===standalone)
  ))return new Response('{}',{status:400});
  if(meta.ghi_chú==='MOCK_CROP'&&name==='art_review'){
    const first=content.find(x=>x.type==='input_image');
    const source=Buffer.from(first.image_url.split(',')[1],'base64');
    if(source.readUInt32BE(16)!==60||source.readUInt32BE(20)!==60||
      !body.instructions.includes('tọa độ góp ý theo khung ảnh cắt'))return new Response('{}',{status:400});
    const finding={outcome:'Chưa có chuẩn nội bộ',category:'keep',priority:'Thấp',region:{label:'Hình trong vùng',kind:subject,x:.25,y:.25,w:.5,h:.5},
      observation:'Hình sáng tách rõ.',hypothesis:'',impact:'',action:'',verify:'',sourceIds:[],...(subject==='Icon'?{edgeBasis:'none'}:{})};
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({findings:[finding]})}]}]});
  }
  const characterInUi=subject==='UI có nhân vật'&&['Cấu trúc, shape và silhouette','Tỷ lệ, pose và phối cảnh','Phân cấp khối và mật độ chi tiết','Render, ánh sáng và chất liệu'].includes(meta.tiêu_chí);
  const reviewsCharacter=subject==='Nhân vật'||characterInUi;
  if(['art_review','art_comparison'].includes(name)&&(
    body.instructions.includes('Chọn mức nhận xét theo giai đoạn')!==reviewsCharacter||
    body.instructions.includes('Xét phần nhân vật nhìn thấy trong UI')!==characterInUi||
    body.instructions.includes('Review Character')
  ))return new Response('{}',{status:400});
  if(meta.ghi_chú==='MOCK_CHAR_OTHER_GAME'&&/20%|75%|tháo và lắp cánh/.test(body.instructions))return new Response('{}',{status:400});
  if(meta.ghi_chú==='MOCK_CHAR_FISHING'){
    const checks={
      'Tỷ lệ, pose và phối cảnh':'20%',
      'Vai trò màu và cách phối màu':'75%',
      'Cấu trúc, shape và silhouette':'tháo và lắp cánh',
    };
    const expected=checks[meta.tiêu_chí];
    if(!expected||!body.instructions.includes(expected))return new Response('{}',{status:400});
  }
  if(name==='art_detection'&&hasDirection)return new Response('{}',{status:400});
  if(name==='art_review'){
    const reviewsUi=subject==='UI thuần'||(subject==='UI có nhân vật'&&!characterInUi);
    const reviewsLayout=meta.tiêu_chí==='Bố cục, căn lề và phân cấp chữ';
    const reviewsGameReadability=subject!=='Icon'&&['Vai trò màu và cách phối màu','Xung đột nền, VFX và UI'].includes(meta.tiêu_chí);
    const reviewsShot=meta.loại_ảnh==='Background'&&meta.màn==='Cutscene mở đầu';
    if(hasDirection!==(subject!=='Icon')||hasUiFocus!==reviewsUi||hasCharacterFocus!==reviewsCharacter||
      body.instructions.includes('Review Game Icon')!==(subject==='Icon')||
      body.instructions.includes('Critique Composition')!==reviewsLayout||
      body.instructions.includes('Game Visuals')!==reviewsGameReadability||
      body.instructions.includes('Art Director và quay phim game')!==reviewsShot)return new Response('{}',{status:400});
  }
  const region={label:'Vào trận',kind:'UI thuần',x:.68,y:.8,w:.28,h:.1};
  const sourceIds=content.filter(x=>x.type==='input_text'&&x.text.startsWith('{"id"')).map(x=>JSON.parse(x.text).id);
  if(name==='art_review'&&meta.loại_ảnh==='Icon'){
    const schema=body.text.format.schema.properties.findings.items.properties;
    if(meta.png_icon_có_pixel_trong_suốt!==true||!schema.edgeBasis||!body.instructions.includes('mép canvas là mép bản xuất'))return new Response('{}',{status:400});
    const [width,height]=meta.kích_thước_game;
    const bounds=width&&height?width+' × '+height+' px đã khai báo':'40 px mô phỏng';
    const previewPrefix='Ảnh xem thử trong ô '+bounds;
    const previews=content.filter(part=>part.type==='input_text'&&part.text.startsWith('Ảnh xem thử trong ô'));
    if(previews.length!==1+sourceIds.length||
      previews.some(part=>!part.text.startsWith(previewPrefix)))return new Response('{}',{status:400});
    const finding={outcome:'Chưa có chuẩn nội bộ',category:'suggestion',priority:'Vừa',region:null,hypothesis:'',impact:'',action:'',verify:'',sourceIds:[]};
    const findings=[{...finding,edgeBasis:'canvas-only',observation:'Đầu cờ sát mép file.'}];
    if(meta.ghi_chú!=='MOCK_ONLY_CANVAS_EDGE')findings.push(
      {...finding,edgeBasis:'source-truncated',observation:'Nét viền bị đứt rõ trong nguồn.'},
      {...finding,edgeBasis:'game-clipped',observation:'Mặt nạ ô che quai trong game.'},
    );
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({findings})}]}]});
  }
  if(name==='art_comparison'){
    if(sourceIds.length!==1||!content.some(x=>x.type==='input_text'&&x.text.startsWith('Mẫu đã duyệt'))||
      (body.instructions.match(/Skill chấm điểm:/g)||[]).length!==1||!body.text.format.schema.properties.evidence)return new Response('{}',{status:400});
    const previewCount=content.filter(x=>x.type==='input_text'&&x.text.startsWith('Ảnh thu nhỏ thử 64 px')).length;
    if(previewCount!==(subject==='Icon'?2:0))return new Response('{}',{status:400});
    if(subject==='Icon'&&(!body.instructions.includes('mép canvas là mép bản xuất')||!body.instructions.includes('Skill chấm điểm: Review Game Icon')))return new Response('{}',{status:400});
    const points=meta.ghi_chú==='MOCK_SCORE_NO_EVIDENCE'?null:
      {criterion:meta.ghi_chú==='MOCK_SCORE_INVALID'?51:45,reference:25,inGame:15};
    const evidence=points?{criterion:'Các hàng thẻ thẳng.',reference:'Nhãn nằm cùng ô.',inGame:'Nút có viền sáng.'}:null;
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({
      points,evidence,summary:'Đối chiếu cho thấy cách nhóm nội dung tương đồng.',
    })}]}]});
  }
  const result=name==='art_detection'
    ? {kind:'UI có nhân vật',ambiguity:'',regions:[region,{...region,label:'Nhân vật chủ đạo',kind:'Nhân vật',x:.29,y:.12,w:.46,h:.6}]}
    : {findings:[{outcome:'Cần xem lại',priority:'Vừa',region:meta.vùng_chọn?region:null,observation:'Mô phỏng sai số 6 px để kiểm tra bộ lọc.',hypothesis:'',impact:'',action:'',verify:'',sourceIds:[...sourceIds,'invented-rule']} ]};
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(result)}]}]});
};`;
const codexStub = `
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
const original = childProcess.spawn;
childProcess.spawn = (program, args, options) => {
  if(args[0]!=='app-server')return original(program,args,options);
  const profile=options.cwd;
  const marker=join(profile,'codex-test-connected');
  const proc=new EventEmitter();
  proc.stdout=new PassThrough();
  proc.stderr=new PassThrough();
  proc.exitCode=null;
  proc.killed=false;
  proc.kill=()=>{if(proc.killed)return false;proc.killed=true;proc.stdout.end();proc.stderr.end();proc.emit('exit',0);return true;};
  const emit=packet=>{if(!proc.killed)proc.stdout.write(JSON.stringify(packet)+String.fromCharCode(10));};
  proc.stdin=new Writable({write(chunk,_encoding,done){
    const {method,id,params}=JSON.parse(String(chunk));
    const reply=result=>emit({id,result});
    const fail=()=>emit({id,error:{code:-32602,message:'Invalid test request'}});
    if(method==='initialize'){reply({});}
    else if(method==='account/read'){reply({account:existsSync(marker)?{type:'chatgpt'}:null});}
    else if(method==='account/login/start'){
      reply({type:'chatgpt',authUrl:'https://auth.openai.com/authorize?client_id=test'});
      setTimeout(()=>{if(!proc.killed){writeFileSync(marker,'');emit({method:'account/login/completed',params:{success:true}});}},30);
    }
    else if(method==='model/list'){reply({data:[
      {model:'qa-vision',displayName:'QA Vision',isDefault:true,inputModalities:['text','image']},
      {model:'qa-text',displayName:'QA Text',inputModalities:['text']},
    ],nextCursor:null});}
    else if(method==='thread/start'){
      if(params.model!=='qa-vision'||params.ephemeral!==true||params.sandbox!=='read-only'||params.approvalPolicy!=='never'||!args.includes('shell_tool'))fail();
      else reply({thread:{id:'thread-qa'},model:'qa-vision-2026'});
    }
    else if(method==='turn/start'){
      const image=params.input.find(part=>part.type==='localImage');
      const instructions=params.input[0]?.text||'';
      const comparison=!!params.outputSchema.properties.points;
      const expectedGuidance=comparison?instructions.includes('Skill chấm điểm: Critique Composition'):
        instructions.includes('Game Art Director')&&instructions.includes('thứ tự chú ý của chữ')&&instructions.includes('Critique Composition');
      if(!image||dirname(image.path)!==params.cwd||!readFileSync(image.path).subarray(0,4).equals(Buffer.from([137,80,78,71]))||
        params.sandboxPolicy.type!=='readOnly'||params.sandboxPolicy.networkAccess!==false||(!comparison&&!params.outputSchema.properties.findings)||
        !expectedGuidance||instructions.includes('khả năng nhận diện nhân vật')||
        instructions.includes('Art Director và quay phim game'))fail();
      else {
        // Exercise notifications arriving before the response.
        const result=comparison?{points:{criterion:45,reference:25,inGame:15},evidence:{criterion:'Hàng nút thẳng.',reference:'Lề hai bên đồng đều.',inGame:'Nhãn tách rõ khỏi nền.'},summary:'So sánh mẫu QA.'}:{findings:[{
          outcome:'Cần xem lại',priority:'Vừa',region:null,observation:'Phản hồi thị giác từ Codex QA.',hypothesis:'',impact:'',action:'',verify:'',sourceIds:[]
        }]};
        const item={type:'agentMessage',phase:'final_answer',text:JSON.stringify(result)};
        emit({method:'item/completed',params:{threadId:'thread-qa',turnId:'turn-qa',item}});
        emit({method:'turn/completed',params:{threadId:'thread-qa',turn:{id:'turn-qa',status:'completed'}}});
        reply({turn:{id:'turn-qa'}});
      }
    }
    done();
  }});
  return proc;
};
syncBuiltinESMExports();
`;
async function start(directory,port,mock=false){
  const transport=mock==='codex'?codexStub:mock?stub:null;
  const args=transport?['--import','data:text/javascript,'+encodeURIComponent(transport),'scripts/local.mjs']:['scripts/local.mjs'];
  const child=spawn(process.execPath,args,{env:{...process.env,PORT:String(port),ART_DATA_DIR:directory,
    OPENAI_API_KEY:mock===true?'mock-transport-test':' ',OPENAI_REVIEW_MODEL:'gpt-5.4-mini',
    ...(mock==='codex'?{ART_CODEX_BIN:process.execPath}:{})},windowsHide:true});
  const logs=[];
  child.stderr.on('data',chunk=>logs.push(String(chunk)));
  const listening=await Promise.race([once(child.stdout,'data'),once(child,'close').then(()=>null)]);
  assert.ok(listening,String(logs));
  return {base:'http://127.0.0.1:'+port,close:async()=>{const closed=once(child,'close');child.kill();await closed;}};
}
const box=(label,kind,x,y,w,h)=>({label,kind,x,y,w,h});
function client(base){
  const endpoint=base+'/api/studio';
  async function parse(response,expected) {
    const res=await response;
    const data=await res.json();
    assert.equal(res.status,expected,JSON.stringify(data));
    return data;
  }
  const state=()=>parse(fetch(endpoint),200);
  const call=(action,payload,code=200)=>parse(fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...payload})}),code);
  const upload=async(data,details={})=>{
    const form=new FormData();
    form.append('files',new Blob([data],{type:'image/png'}),'nguyen-ban.png');
    form.set('details',JSON.stringify({style:'Style QA',...details}));
    return (await parse(fetch(endpoint,{method:'POST',body:form}),201))[0];
  };
  return {state,call,upload};
}

test('Model review lưu nguồn, lọc model thị giác và ghi model Codex đã chạy',async()=>{
  const directory=await mkdtemp(resolve(tmpdir(),'art-codex-mock-'));
  const port=await availablePort();
  let server=await start(directory,port,'codex');
  try {
    const {state,upload,call}=client(server.base);
    const asset=await upload(await uiImage(),{kind:'UI thuần'});
    assert.equal((await state()).modelSettings.provider,'openai');
    await call('modelSettings',{provider:'openai',openaiModel:'vision-replacement'});
    await call('modelSettings',{provider:'codex',codexModel:'qa-vision'});
    assert.match((await call('aiReview',{id:asset.id,criterion:'layout'},503)).error,/Chưa đăng nhập Codex/);
    assert.equal((await call('codexStatus',{})).state,'signed-out');
    assert.equal(new URL((await call('codexLogin',{})).authUrl).hostname,'auth.openai.com');
    let status;
    for(let i=0;i<12;i++){
      status=await call('codexStatus',{});
      if(status.state==='ready')break;
      await new Promise(resolve=>setTimeout(resolve,20));
    }
    assert.equal(status?.state,'ready');
    assert.deepEqual(status.models.map(m=>m.id),['qa-vision']);
    const result=await call('aiReview',{id:asset.id,criterion:'layout'});
    assert.equal(result.provider,'codex');
    assert.equal(result.model,'qa-vision-2026');
    assert.equal(result.findings[0].observation,'Phản hồi thị giác từ Codex QA.');
    const sample=await upload(await uiImage(),{kind:'UI thuần'});
    const rule=await call('rule',{afterId:sample.id,kind:'UI thuần',criterion:'layout',state:'Đã duyệt',title:'Mẫu so sánh Codex'});
    const compared=await call('scoreComparison',{id:asset.id,criterion:'layout',referenceId:rule.id});
    assert.equal(compared.provider,'codex');
    assert.equal(compared.comparison.total,85);
    assert.equal(compared.comparison.guide,'Critique Composition');
    assert.equal(compared.comparison.evidence.criterion,'Hàng nút thẳng.');
    await server.close();
    server=await start(directory,port,'codex');
    const restored=client(server.base);
    const workspace=await restored.state();
    assert.equal(workspace.modelSettings.provider,'codex');
    assert.equal(workspace.modelSettings.openaiModel,'vision-replacement');
    assert.equal(workspace.modelSettings.codexModel,'qa-vision');
    assert.equal(workspace.reviews.find(r=>r.id===result.id)?.model,'qa-vision-2026');
    assert.deepEqual(workspace.reviews.find(r=>r.id===compared.id)?.comparison,compared.comparison);
    assert.equal((await restored.call('codexStatus',{})).state,'ready');
  } finally {
    await server.close();
    await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:150});
  }
});

test('Thùng rác lưu theo nhóm, giữ lịch sử và khôi phục được sau khởi động lại',async()=>{
  const directory=await mkdtemp(resolve(tmpdir(),'art-trash-'));
  const port=await availablePort();
  let server=await start(directory,port);
  try {
    const {state,upload,call}=client(server.base);
    const image=await shopImage({fixed:true});
    const prior=await upload(image,{name:'Mẫu QA',kind:'UI thuần'});
    const latest=await upload(image,{parentId:prior.id,version:'v2'});
    const target=await upload(image,{name:'Ảnh đích',kind:'UI thuần'});
    const other=await upload(image,{name:'Ảnh dọn riêng',kind:'UI thuần'});
    const standard=await call('rule',{afterId:latest.id,beforeId:prior.id,kind:'UI thuần',criterion:'layout',state:'Đã duyệt',title:'Mẫu QA'});
    const independent=await call('rule',{afterId:target.id,beforeId:prior.id,kind:'UI thuần',criterion:'layout',state:'Đã duyệt',title:'Mẫu giữ lại',sourceIds:[standard.id]});
    await call('link',{id:target.id,assetId:prior.id,role:'Background'});
    const ownReview=await call('review',{id:prior.id,criterion:'layout',finding:{observation:'Góp ý thuộc artwork sẽ xóa.'}});
    await call('finalize',{id:latest.id,reason:'Chốt dữ liệu QA.'});
    const past=await call('review',{id:target.id,criterion:'layout',referenceIds:[standard.id],finding:{observation:'Đã đối chiếu với mẫu.'}});
    assert.deepEqual(past.references.map(rule=>rule.id),[standard.id]);
    await call('trashArtwork',{groupIds:[latest.groupId,'invalid-group']},409);
    assert.deepEqual((await state()).trash,[]);
    await call('trashArtwork',{groupIds:[latest.groupId,other.groupId]});
    const first=(await state()).trash;
    await call('trashArtwork',{groupIds:[latest.groupId,latest.groupId]});
    assert.deepEqual((await state()).trash,first);
    const raw=await fetch(server.base+'/api/images/'+prior.id);
    assert.deepEqual(Buffer.from(await raw.arrayBuffer()),image);
    await call('review',{id:prior.id,criterion:'layout',finding:{observation:'Mục đã đưa vào thùng rác.'}},409);
    const during=await call('review',{id:target.id,criterion:'layout',finding:{observation:'Chuẩn tạm thời ẩn.'}});
    assert.deepEqual(during.references,[]);
    await server.close();
    server=await start(directory,port);
    const reopened=client(server.base);
    assert.deepEqual((await reopened.state()).trash,first);
    await reopened.call('restoreArtwork',{groupIds:[latest.groupId]});
    const restored=await reopened.state();
    assert.deepEqual(restored.trash.map(entry=>entry.groupId),[other.groupId]);
    assert.deepEqual(restored.assets.filter(asset=>asset.groupId===latest.groupId).map(asset=>asset.version),['v1','v2']);
    assert.equal(restored.reviews.find(review=>review.id===past.id)?.references[0]?.id,standard.id);
    const after=await reopened.call('review',{id:target.id,criterion:'layout',finding:{observation:'Mẫu đã khôi phục.'}});
    assert.deepEqual(after.references.map(rule=>rule.id),[standard.id]);
    await reopened.call('purgeArtwork',{groupId:latest.groupId,confirmed:true},409);
    await reopened.call('trashArtwork',{groupIds:[latest.groupId]});
    await reopened.call('purgeArtwork',{groupId:latest.groupId},400);
    assert.equal((await reopened.state()).assets.some(art=>art.id===prior.id),true);
    assert.deepEqual(await reopened.call('purgeArtwork',{groupId:latest.groupId,confirmed:true}),{count:2,pendingFiles:0});
    const purged=await reopened.state();
    assert.deepEqual(purged.trash.map(entry=>entry.groupId),[other.groupId]);
    assert.equal(purged.assets.some(art=>art.groupId===latest.groupId),false);
    assert.equal(purged.reviews.some(review=>review.id===ownReview.id),false);
    assert.equal(purged.approvals.some(approval=>approval.assetId===latest.id),false);
    assert.equal(purged.rules.some(rule=>rule.id===standard.id),false);
    assert.deepEqual(purged.assets.find(a=>a.id===target.id)?.relations,[]);
    assert.deepEqual(purged.reviews.find(r=>r.id===past.id)?.references,[]);
    assert.deepEqual(purged.reviews.find(r=>r.id===past.id)?.findings[0].sourceIds,[]);
    assert.equal(purged.rules.find(rule=>rule.id===independent.id)?.beforeId,'');
    assert.deepEqual(purged.rules.find(rule=>rule.id===independent.id)?.sourceIds,[]);
    for (const asset of [prior,latest]) {
      assert.equal((await fetch(server.base+'/api/images/'+asset.id)).status,404);
      await assert.rejects(access(resolve(directory,'images',asset.filename)),{code:'ENOENT'});
    }
    await access(resolve(directory,'images',target.filename));
  } finally {
    await server.close();
    await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:150});
  }
});

test('Nghiệm thu lưu trữ và review thủ công A–F',async t=>{
  const directory=await mkdtemp(resolve(tmpdir(),'art-acceptance-'));
  const port=await availablePort();
  let server=await start(directory,port);
  try{
    const {state,call,upload}=client(server.base);
    const layoutImage=await shopImage({fixed:true});
    const original=await uiImage();
    let ui,character,button,shop,price,issue,layout;
    const shopMeta={kind:'UI thuần',screen:'Cửa hàng',goal:'Phân biệt giá mua và số lượng nhận'};
    await t.test('A. Upload, chỉnh hai vùng, mở lại và kiểm tra ảnh gốc',async()=>{
      ui=await upload(original,{kind:'UI có nhân vật',displayWidth:390,screen:'Chọn tướng'});
      const returned=await fetch(server.base+'/api/images/'+ui.id);
      assert.deepEqual(Buffer.from(await returned.arrayBuffer()),original);
      const preview=await fetch(server.base+'/api/images/'+ui.id+'?thumbnail');
      const thumbnail=Buffer.from(await preview.arrayBuffer());
      const metadata=await sharp(thumbnail).metadata();
      assert.equal(preview.headers.get('content-type'),'image/webp');
      assert.ok(thumbnail.length<original.length&&Math.max(metadata.width,metadata.height)<=480);
      const download=await fetch(server.base+'/api/images/'+ui.id+'?thumbnail&download');
      assert.deepEqual(Buffer.from(await download.arrayBuffer()),original);
      character=await call('region',{id:ui.id,region:box('Nhân vật','Nhân vật',.25,.1,.5,.73)});
      button=await call('region',{id:ui.id,region:box('Vào trận','UI thuần',.68,.8,.28,.11)});
      button=await call('region',{id:ui.id,region:{...button,w:.26}});
      const selected=(await state()).assets.find(a=>a.id===ui.id);
      assert.deepEqual(selected.regions,[character,button]);
      const pixelImage=await sharp({create:{width:8,height:8,channels:4,background:'#33445580'}}).png().toBuffer();
      const transparent=await upload(pixelImage,{kind:'Icon'});
      const saved=await fetch(server.base+'/api/images/'+transparent.id);
      assert.deepEqual(Buffer.from(await saved.arrayBuffer()),pixelImage);
      const color=await call('color',{id:transparent.id,x:.2,y:.3,role:'Màu nút chính'});
      assert.equal(color.hex,'#334455');
      const measure=await call('distance',{id:ui.id,x1:0,y1:0,x2:.1,y2:0,label:'Thử phép đo'});
      assert.equal(measure.px,86);
      await call('review',{id:ui.id,criterion:'shape',regionId:character.id,finding:{outcome:'Đạt',observation:'Dáng nhân vật đọc rõ.'}});
    });
    await t.test('B. Giới hạn mẫu theo layout, style và trạng thái phiên bản',async()=>{
      const source=await upload(layoutImage,shopMeta);
      shop=await upload(await shopImage(),shopMeta);
      layout=await call('rule',{afterId:source.id,...shopMeta,criterion:'layout',style:'Style QA',state:'Đã duyệt',title:'Chuẩn layout'});
      const reference=await call('review',{id:shop.id,criterion:'layout',finding:{observation:'Còn khoảng đệm.',sourceIds:[layout.id]}});
      assert.equal(reference.references[0].id,layout.id);
      const color=await call('review',{id:shop.id,criterion:'color',referenceIds:[layout.id],finding:{observation:'Chưa có căn cứ màu.',sourceIds:[layout.id]}});
      assert.deepEqual(color.references,[]);
      assert.deepEqual(color.findings[0].sourceIds,[]);
      const newRule=await call('rule',{afterId:source.id,previousId:layout.id,...shopMeta,criterion:'layout',style:'Style QA',state:'Đã duyệt',title:'Chuẩn layout v2'});
      const records=await state();
      assert.equal(records.rules.find(r=>r.id===layout.id).state,'Ngừng áp dụng');
      assert.equal(records.reviews.find(r=>r.id===reference.id).references[0].revision,1);
      assert.equal(newRule.revision,2);
      const differentStyle=await upload(layoutImage,{...shopMeta,style:'Style khác'});
      const unrelated=await call('review',{id:differentStyle.id,criterion:'layout',finding:{observation:'So sánh style khác.'}});
      assert.deepEqual(unrelated.references,[]);
    });
    await t.test('C. Lưu vùng giá và vùng nhận, mở lý do xác nhận',async()=>{
      price=await call('region',{id:shop.id,region:box('Giá mua','UI thuần',.22,.73,.23,.07)});
      const reward=await call('region',{id:shop.id,region:box('Phần thưởng','UI thuần',.52,.73,.26,.07)});
      issue=await call('review',{id:shop.id,regionId:price.id,criterion:'economy',finding:{observation:'500 kim cương đứng cùng hàng với ×10 vật phẩm.',hypothesis:'Cần playtest để xác nhận nhầm lẫn.',priority:'Cao',impact:'Giá dễ chìm.',action:'Nhắc giá ở nút Mua.',verify:'Đọc lại giá và lượng nhận.'}});
      await call('review',{id:shop.id,regionId:reward.id,criterion:'economy',finding:{observation:'×10 vật phẩm là lượng nhận.'}});
      const decision=await call('finding',{reviewId:issue.id,findingId:issue.findings[0].id,reason:'Hai cụm giá và nhận cùng hàng và màu yếu.'});
      assert.equal(decision.findings[0].region.id,price.id);
      assert.equal(decision.findings[0].reason,'Hai cụm giá và nhận cùng hàng và màu yếu.');
      assert.equal((await state()).assets.find(a=>a.id===shop.id).stage,'Cần sửa');
    });
    await t.test('D. Góp ý xung đột nền chỉ đúng khung nút',async()=>{
      const run=await call('review',{id:ui.id,criterion:'contrast',regionId:button.id,finding:{observation:'Pha lê sáng phía sau cạnh dưới nút.',action:'Hạ sáng cụm pha lê.'}});
      assert.deepEqual(run.findings[0].region,button);
      assert.doesNotMatch(run.findings[0].observation,/\d+\s*px/);
    });
    await t.test('Phiếu sửa chỉ lưu mục được chọn và từ chối mục sai phiên bản',async()=>{
      const art=await upload(layoutImage,shopMeta);
      const note=async category=>(await call('review',{id:art.id,criterion:'layout',
        finding:{category,observation:'Quan sát '+category,action:'Kiểm tra khoảng cách.'}})).findings[0].id;
      const first=await note('fix'),second=await note('suggestion'),keep=await note('keep');
      const submit=(findingIds,status=200)=>call('requestChanges',{id:art.id,findingIds},status);
      for(const invalid of [[],[first,keep],[issue.findings[0].id]])await submit(invalid,400);
      const results=async()=>Object.fromEntries((await state()).reviews.filter(r=>r.assetId===art.id).flatMap(r=>r.findings.map(f=>[f.id,f])));
      assert.equal((await results())[first].state,'Góp ý thủ công');
      await submit([second]);
      const saved=await results();
      assert.equal(saved[first].inTicket,undefined);
      assert.equal(saved[second].state,'Đã xác nhận');
      assert.equal(saved[second].inTicket,true);
      assert.equal((await state()).assets.find(a=>a.id===art.id).stage,'Cần sửa');
      await submit([first]);
      const replaced=await results();
      assert.equal(replaced[second].inTicket,false);
      assert.equal(replaced[first].inTicket,true);
      await call('finalize',{id:art.id});
      await submit([first],400);
    });
    await t.test('E. Thiếu key báo 503, lượt thủ công và ảnh vẫn lưu',async()=>{
      assert.equal((await state()).ai,false);
      const failure=await call('aiReview',{id:shop.id,regionId:price.id,criterion:'economy'},503);
      assert.match(failure.error,/OPENAI_API_KEY/);
      const recognizer=await call('recognize',{id:shop.id},503);
      assert.match(recognizer.error,/OPENAI_API_KEY/);
      assert.ok((await state()).reviews.some(r=>r.id===issue.id));
    });
    await t.test('F. Chốt, chống trùng, tái sử dụng đúng tiêu chí và khởi động lại',async()=>{
      const revision=await upload(layoutImage,{parentId:shop.id,version:'v2'});
      const newPrice=await call('region',{id:revision.id,region:box('Giá mua','UI thuần',.21,.8,.57,.1)});
      await call('finding',{reviewId:issue.id,findingId:issue.findings[0].id,resolvedOn:revision.id,resolution:'Giá nằm trong nút Mua và đã đọc ở kích thước game.'});
      const approvalInput={id:revision.id,beforeId:shop.id,reason:'Tách giá và lượng nhận.',lessons:[{title:'Giá trong nút Mua',criterion:'economy',regionId:newPrice.id,beforeRegionId:price.id,screen:'Cửa hàng',kind:'UI thuần',scope:'Thẻ cửa hàng thường',approve:true}]};
      const approval=await call('finalize',approvalInput);
      await call('finalize',approvalInput);
      assert.equal(approval.resolved[0].resolvedOn,revision.id);
      const missingReason=await upload(layoutImage,shopMeta);
      await call('finalize',{id:missingReason.id,reason:'',lessons:[{title:'Chờ xác nhận lý do',criterion:'economy',approve:true}]});
      const results=await state();
      const matches=results.rules.filter(r=>r.approvalId===approval.id);
      assert.equal(matches.length,1);
      const lesson=matches[0];
      assert.equal(lesson.beforeId,shop.id);
      assert.deepEqual(lesson.region,newPrice);
      assert.deepEqual(lesson.beforeRegion,price);
      assert.equal(results.rules.find(r=>r.afterId===missingReason.id).state,'Đề xuất');
      const newShop=await upload(await shopImage({price:'650 kim cương'}),shopMeta);
      const fresh=await call('review',{id:newShop.id,criterion:'economy',finding:{observation:'Đối chiếu thẻ khác.',sourceIds:[lesson.id]}});
      assert.deepEqual(fresh.references.map(r=>r.id),[lesson.id]);
      const otherCriterion=await call('review',{id:newShop.id,criterion:'color',finding:{observation:'Không có mẫu màu.'}});
      assert.deepEqual(otherCriterion.references,[]);
      const old=await upload(layoutImage,{parentId:shop.id,version:'v0',order:0});
      assert.ok(old.created>=revision.created && old.order<revision.order);
      await server.close();
      server=await start(directory,port);
      const persistent=await client(server.base).state();
      assert.deepEqual(persistent.assets.find(a=>a.id===ui.id).regions,[character,button]);
      assert.equal(persistent.approvals.find(a=>a.id===revision.id).beforeId,shop.id);
      assert.ok(persistent.reviews.some(r=>r.id===fresh.id));
    });
  }finally{
    await server.close();
    await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:150});
  }
});

test('Nhận diện, Responses payload, cô lập tiêu chí và lỗi nhà cung cấp (mock)',async()=>{
  const directory=await mkdtemp(resolve(tmpdir(),'art-openai-mock-'));
  const port=await availablePort();
  const server=await start(directory,port,true);
  try{
    const {state,upload,call}=client(server.base);
    const art=await uiImage();
    const source=await upload(art,{kind:'UI thuần'});
    const asset=await upload(art,{kind:'UI có nhân vật',screen:'Cutscene overlay'});
    const unclassified=await upload(art,{kind:'Chưa phân loại'});
    await call('recognize',{id:unclassified.id,applyKind:true});
    await call('recognize',{id:source.id,applyKind:true});
    const classifiedWorkspace=await state();
    const classified=classifiedWorkspace.assets.find(a=>a.id===unclassified.id);
    assert.equal(classified?.kind,'UI có nhân vật');
    assert.deepEqual(classified?.regions,[]);
    assert.equal(classifiedWorkspace.assets.find(a=>a.id===source.id)?.kind,'UI thuần');
    const detection=await call('recognize',{id:asset.id});
    assert.equal(detection.regions.length,2);
    detection.regions[0].label='Nút chính';
    await call('applyDetection',{id:asset.id,kind:detection.kind,regions:detection.regions});
    const layout=await call('rule',{afterId:source.id,kind:'UI thuần',criterion:'layout',state:'Đã duyệt',title:'Kiểm tra bố cục'});
    const ids={id:asset.id,regionId:detection.regions[0].id,referenceIds:[layout.id]};
    const reviewed=await call('aiReview',{id:ids.id,regionId:ids.regionId,criterion:'layout'});
    assert.deepEqual(reviewed.findings[0].sourceIds,[layout.id]);
    assert.doesNotMatch(reviewed.findings[0].observation,/6\s*px/);
    const reviewedColor=await call('aiReview',{...ids,criterion:'color'});
    assert.deepEqual(reviewedColor.findings[0].sourceIds,[]);
    assert.equal(reviewedColor.findings[0].outcome,'Chưa có chuẩn nội bộ');
    await call('aiReview',{id:asset.id,regionId:detection.regions[1].id,criterion:'shape'});
    const gameplayBackground=await upload(art,{kind:'Background',screen:'Túi đồ'});
    await call('aiReview',{id:gameplayBackground.id,criterion:'contrast'});
    const cutsceneBackground=await upload(art,{kind:'Background',screen:'Cutscene mở đầu'});
    await call('aiReview',{id:cutsceneBackground.id,criterion:'contrast'});
    const sceneRule=await call('rule',{afterId:gameplayBackground.id,kind:'Background',criterion:'contrast',state:'Đã duyệt',title:'Mẫu cảnh'});
    const sceneScore=await call('scoreComparison',{id:cutsceneBackground.id,criterion:'contrast',referenceId:sceneRule.id});
    assert.equal(sceneScore.comparison.guide,'Art Director và quay phim game');
    const iconSample=await upload(art,{kind:'Icon'});
    const generatedIcon=await upload(art,{kind:'Icon',usage:'Icon tạo bằng AI'});
    const iconRule=await call('rule',{afterId:iconSample.id,kind:'Icon',criterion:'icon',state:'Đã duyệt',title:'Mẫu icon'});
    const iconTarget={id:generatedIcon.id,criterion:'icon',referenceId:iconRule.id};
    const generatedScore=await call('scoreComparison',iconTarget);
    assert.equal(generatedScore.comparison.guide,'Review Game Icon');
    assert.equal(generatedScore.comparison.scope,'standalone-icon');
    assert.equal((await call('scoreComparison',iconTarget)).comparison.guide,'Review Game Icon');
    assert.equal((await call('scoreComparison',iconTarget)).comparison.guide,'Review Game Icon');
    assert.equal((await call('scoreComparison',iconTarget)).comparison.guide,'Review Game Icon');
    await call('asset',{id:generatedIcon.id,usage:'Icon trong Túi đồ'});
    const renderRule=await call('rule',{afterId:iconSample.id,kind:'Icon',criterion:'render',state:'Đã duyệt',title:'Mẫu ánh sáng'});
    const renderScore=await call('scoreComparison',{id:generatedIcon.id,criterion:'render',referenceId:renderRule.id});
    assert.equal(renderScore.comparison.guide,'Review Game Icon');
    await call('link',{id:generatedIcon.id,assetId:gameplayBackground.id,role:'Screenshot ngữ cảnh'});
    const contextualIcon=await call('scoreComparison',iconTarget);
    assert.equal(contextualIcon.comparison.scope,'standalone-icon');
    assert.deepEqual(contextualIcon.context.relations,[]);
    const transparentPng=await sharp({create:{width:48,height:48,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
      .composite([{input:{create:{width:24,height:36,channels:4,background:{r:20,g:150,b:90,alpha:1}}},left:12,top:0}]).png().toBuffer();
    const clippedIcon=await upload(transparentPng,{kind:'Icon'});
    const edgeReview={id:clippedIcon.id,criterion:'icon'};
    const isolated=await call('aiReview',edgeReview);
    assert.deepEqual(isolated.findings.map(f=>f.observation),['Nét viền bị đứt rõ trong nguồn.']);
    await call('asset',{id:clippedIcon.id,displayWidth:36,displayHeight:32});
    const paired=await call('aiReview',{...edgeReview,referenceIds:[iconRule.id]});
    assert.equal(paired.references[0].id,iconRule.id);
    await call('asset',{id:clippedIcon.id,notes:'MOCK_ONLY_CANVAS_EDGE'});
    assert.deepEqual((await call('aiReview',edgeReview)).findings,[]);
    await call('asset',{id:clippedIcon.id,notes:'Có ảnh ngữ cảnh kiểm tra'});
    await call('link',{id:clippedIcon.id,assetId:gameplayBackground.id,role:'Screenshot ngữ cảnh'});
    const withScreenshot=await call('aiReview',edgeReview);
    assert.deepEqual(withScreenshot.findings.map(f=>f.observation),['Nét viền bị đứt rõ trong nguồn.']);
    assert.deepEqual(withScreenshot.context.relations,[]);
    const scoreTarget={id:source.id,criterion:'layout'};
    await call('scoreComparison',{...scoreTarget,referenceId:layout.id},400);
    const scoreAsset=await upload(art,{kind:'UI thuần'});
    const comparison={id:scoreAsset.id,criterion:'layout',referenceId:layout.id};
    await call('scoreComparison',{...comparison,threshold:101},400);
    const scored=await call('scoreComparison',comparison);
    assert.equal(scored.references[0].id,layout.id);
    assert.equal(scored.comparison.total,85);
    assert.equal(scored.comparison.threshold,85);
    assert.equal(scored.comparison.guide,'Critique Composition');
    assert.equal(scored.comparison.evidence.reference,'Nhãn nằm cùng ô.');
    const rescored=await call('scoreComparison',{id:scoreAsset.id,criterion:'layout',threshold:90});
    assert.equal(rescored.comparison.threshold,90);
    assert.equal(rescored.comparison.guide,'Game Art Director');
    assert.equal(rescored.references[0].id,layout.id);
    assert.equal((await call('scoreComparison',comparison)).comparison.guide,'Design Review');
    assert.equal((await state()).assets.find(a=>a.id===scoreAsset.id)?.stage,'Chưa review');
    await call('asset',{id:scoreAsset.id,notes:'MOCK_SCORE_INVALID'});
    await call('scoreComparison',comparison,502);
    await call('asset',{id:scoreAsset.id,notes:'MOCK_SCORE_NO_EVIDENCE'});
    assert.equal((await call('scoreComparison',comparison)).comparison.total,null);
    await call('asset',{id:asset.id,notes:'MOCK_API_429'});
    const error=await call('aiReview',{...ids,criterion:'layout'},502);
    assert.match(error.error,/429/);
    assert.equal((await state()).reviews.length,20);
    const manual=await call('review',{...ids,criterion:'layout',finding:{observation:'Vẫn lưu sau lỗi.'}});
    assert.equal(manual.origin,'Thủ công');
    await call('demoFinding',{reviewId:manual.id,findingId:manual.findings[0].id},400);
    const withAction=await call('review',{...ids,criterion:'layout',finding:{observation:'Nút Nhận cách xa khung thưởng.',action:'Đặt nút Nhận ngay dưới khung thưởng.'}});
    const demoTarget={reviewId:withAction.id,findingId:withAction.findings[0].id};
    const beforeDemo=await state();
    const result=await call('demoFinding',demoTarget);
    assert.equal(result.plan.label,'Nút Nhận');
    assert.equal(result.plan.source.y,.8);
    assert.equal(result.plan.target.y,.7);
    assert.deepEqual(await state(),beforeDemo);
    const confirmed=await call('finding',{...demoTarget,reason:'Giữ nguyên đề xuất'});
    assert.equal(confirmed.findings[0].action,withAction.findings[0].action);
    await call('finding',{...demoTarget,reason:'Canh theo trục nhô',findingAction:'MOCK_DEMO_ALIGN'});
    const aligned=await call('demoFinding',demoTarget);
    assert.ok(Math.abs(aligned.plan.target.x+.2-.48)<1e-6);
    assert.ok(Math.abs(aligned.plan.target.y-.6488)<1e-6);
    assert.equal(aligned.plan.target.h,.08);
    const keptDemo=await call('finding',{...demoTarget,reason:'Giữ phương án đã duyệt',demoPlan:{
      ...aligned.plan,alignment:{...aligned.plan.alignment,gap:.04},
    }});
    assert.deepEqual((await call('demoFinding',demoTarget)).plan,keptDemo.findings[0].demoPlan);
    await call('finding',{...demoTarget,reason:'Điều chỉnh việc kiểm thử',findingAction:'MOCK_DEMO_OUTSIDE'});
    await call('demoFinding',demoTarget,502);
    await call('finding',{...demoTarget,reason:'Kiểm tra đề xuất đổi màu',findingAction:'Đổi màu nút.'});
    assert.deepEqual(await call('demoFinding',demoTarget),{plan:null,reason:'Đổi màu cần công cụ chỉnh ảnh.'});
    const memory=(await state()).knowledge;
    assert.ok(memory.find(entry=>entry.id==='finding-'+manual.findings[0].id)?.lesson.includes('Vẫn lưu sau lỗi.'));
    assert.ok(memory.find(entry=>entry.id==='finding-'+withAction.findings[0].id)?.lesson.includes('Kiểm tra đề xuất đổi màu'));
    assert.ok(!memory.some(entry=>entry.id==='finding-'+reviewed.findings[0].id));
    const lesson=await call('saveReviewKnowledge',{title:'Căn hàng nhãn',lesson:'Giữ nhãn cùng hàng theo quy tắc kiểm thử.',kinds:['UI thuần'],criteria:['layout']});
    await call('asset',{id:scoreAsset.id,notes:'MOCK_KNOWLEDGE_ON'});
    await call('aiReview',{id:scoreAsset.id,criterion:'layout'});
    await call('scoreComparison',comparison);
    await call('asset',{id:scoreAsset.id,notes:'MOCK_KNOWLEDGE_OFF'});
    await call('aiReview',{id:scoreAsset.id,criterion:'color'});
    await call('setReviewKnowledgeActive',{id:lesson.id,active:false});
    await call('scoreComparison',comparison);
    const scope={kinds:['UI thuần'],criteria:['layout']};
    await call('saveReviewKnowledge',{...scope,title:'Định hướng kiểm thử',lesson:'Giữ rõ ở kích thước game.',projectWide:true});
    for(let index=0;index<4;index++){
      await call('saveReviewKnowledge',{...scope,title:'Kinh nghiệm bổ sung '+index,lesson:'Xem lại khoảng trống khi trình bày.'});
    }
    await call('asset',{id:scoreAsset.id,notes:'MOCK_PROJECT_KNOWLEDGE'});
    await call('aiReview',{id:scoreAsset.id,criterion:'layout'});
    await call('scoreComparison',comparison);

    const character=await upload(art,{kind:'Nhân vật',game:'Bắn cá · Kiểm thử',notes:'MOCK_CHAR_FISHING'});
    await call('aiReview',{id:character.id,criterion:'perspective'});
    await call('aiReview',{id:character.id,criterion:'color'});
    const characterSample=await upload(art,{kind:'Nhân vật',game:character.game});
    const characterRule=await call('rule',{afterId:characterSample.id,kind:'Nhân vật',criterion:'shape',state:'Đã duyệt',title:'Mẫu dáng nhân vật'});
    const characterScore=await call('scoreComparison',{id:character.id,criterion:'shape',referenceId:characterRule.id});
    assert.equal(characterScore.references[0].id,characterRule.id);
    assert.equal(characterScore.comparison.scope,'standalone-art');
    await call('asset',{id:character.id,game:'Game nông trại',notes:'MOCK_CHAR_OTHER_GAME'});
    await call('aiReview',{id:character.id,criterion:'perspective'});
    await call('aiReview',{id:character.id,criterion:'color'});
    await call('aiReview',{id:unclassified.id,criterion:'perspective'});
    const mixedSample=await upload(art,{kind:'UI có nhân vật'});
    const mixedRule=await call('rule',{afterId:mixedSample.id,kind:'UI có nhân vật',criterion:'perspective',state:'Đã duyệt',title:'Mẫu pose nhân vật trong UI'});
    await call('scoreComparison',{id:unclassified.id,criterion:'perspective',referenceId:mixedRule.id});

    const screenImage=await sharp({create:{width:120,height:120,channels:3,background:'#587799'}}).png().toBuffer();
    const screen=await upload(screenImage,{kind:'UI thuần',notes:'MOCK_CROP'});
    await call('link',{id:screen.id,assetId:gameplayBackground.id,role:'Screenshot ngữ cảnh'});
    for(const [kind,criterion] of [['Nhân vật','shape'],['Icon','icon'],['Art Effect','contrast']]){
      const region=await call('region',{id:screen.id,region:box(kind,kind,.25,.25,.5,.5)});
      const reviewed=await call('aiReview',{id:screen.id,regionId:region.id,criterion});
      assert.deepEqual(reviewed.context.relations,[]);
      const found=reviewed.findings[0].region;
      assert.deepEqual([found.x,found.y,found.w,found.h],[.375,.375,.25,.25]);
    }
    await call('asset',{id:screen.id,notes:'MOCK_SCREEN_CONTEXT'});
    for(const [target,criterion] of [[screen,'layout'],[gameplayBackground,'contrast'],[await upload(art,{kind:'Font / Text'}),'layout']]){
      await call('asset',{id:target.id,notes:'MOCK_SCREEN_CONTEXT'});
      await call('link',{id:target.id,assetId:iconSample.id,role:'Screenshot ngữ cảnh'});
      const reviewed=await call('aiReview',{id:target.id,criterion});
      assert.ok(reviewed.context.relations.some(link=>link.assetId===iconSample.id));
    }
  }finally{
    await server.close();
    await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:150});
  }
});
