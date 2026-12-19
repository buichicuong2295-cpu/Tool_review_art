import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,basename,dirname} from 'node:path';
import sharp from 'sharp';
const root=resolve('work/ICA-5a46fddb'),out=resolve('data/ica-export');
const json=async f=>JSON.parse(await readFile(resolve(out,f),'utf8'));
const source=await json('source.json'), linked=await json('Thu_vien/Lien_ket.json');
const known=new Map(linked.resources.map(r=>[r.source.slice(6),r]));
const sha=b=>createHash('sha256').update(b).digest('hex');
const hashes=new Map(source.map(r=>[r.path,r.sha256]));
const read=async p=>{
  if(!hashes.has(p))throw Error(p);
  const b=await readFile(p.startsWith('.build/')?resolve(out,'app-icons',p.slice(7)):resolve(root,p));
  if(sha(b)!==hashes.get(p)){
    if(p.endsWith('.tres')||p.endsWith('.json')){
      const lf=Buffer.from(b.toString().replaceAll('\r\n','\n'));
      if(sha(lf)===hashes.get(p))return lf;
    }
    throw Error('Original expected '+p);
  }
  return b;
};
const index=JSON.parse(await read('assets/markets/vn/frame_index.json')).frames;
const active=new Set(Object.values(index).map(p=>p.slice(6)));
const perSheet=new Map(),all=[],items=[],done=new Set(),issues=[];
async function parallel(tasks,n,fn){
  let i=0;
  await Promise.all(Array.from({length:n},async()=>{while(i<tasks.length)await fn(tasks[i++])}));
}
async function add(p,b,kind,group,title,path,info={}){
  const id=sha(b);
  const img=sharp(b);
  const {width,height}=await img.metadata();
  if(!done.has(id)){
    done.add(id);
    const preview=await img.resize(1600,1600,{fit:'inside',withoutEnlargement:true}).webp({lossless:true,effort:0}).toBuffer();
    await writeFile(resolve(out,'../ica-audit',id+'.webp'),preview);
  }
  const entry={id,kind,group,title,width,height,path,source:'game',origin:'library-5a46fddb'};
  items.push(entry);
  all.push({id,source:p,path,...info});
}
await parallel(source.filter(x=>x.path.endsWith('.tres')),12,async({path:p})=>{
  const text=(await read(p)).toString();
  const sheet=text.match(/path="res:\/\/(assets\/[^"]+)"/)?.[1];
  const rect=k=>text.match(new RegExp(k+' = Rect2[(]([^)]+)[)]'))?.[1].split(',').map(Number);
  const region=rect('region'),margin=rect('margin')||[0,0,0,0];
  if(!region||!sheet)throw Error(p);
  if(!perSheet.has(sheet))perSheet.set(sheet,[]);
  perSheet.get(sheet).push({p,region,margin});
});
console.log(perSheet.size,'atlases');
let count=0;
await parallel([...perSheet.entries()],3,async([sheet,records])=>{
  const raw=await sharp(await read(sheet)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  await parallel(records,4,async({p,region,margin})=>{
    const [left,top,width,height]=region,[l,t,w,h]=margin;
    if(left<0||top<0||width<1||height<1||left+width>raw.info.width||top+height>raw.info.height){
      const key=p.split('/frames/')[1].split('/').slice(1).join('/').replace(/\.tres$/,'');
      const issue={source:p,path:'I_Ca-5a46fddb.zip/'+p,sheet,region,margin,atlasSize:[raw.info.width,raw.info.height],
        status:'invalid-region',indexed:active.has(p),indexedSource:index[key]?.slice(6)};
      issues.push(issue);
      all.push(issue);
      return;
    }
    if(known.has(p)){
      const a=known.get(p);
      all.push({id:a.id,source:p,path:'ica-export/'+a.file,sheet,region,margin});return;
    }
    const image=sharp(raw.data,{raw:raw.info}).extract({left,top,width,height});
    if(w||h)image.extend({left:l,right:w-l,top:t,bottom:h-t,background:'#00000000'});
    const data=await image.png({compressionLevel:2}).toBuffer();
    const part=p.split('/frames/')[1],stem=basename(p,'.tres'),n=stem.replace(/\.(png|jpg)$/i,'');
    const dir=sheet.split('/texture/sheet/').at(-1).replace(/\.png$/i,'');
    const type=/(^|_)(icon|ico)(_|$)|^icon[A-Z]/i.test(n)||/^(item-\d|icon|currency)\//.test(part)?'Icon':'UI_UX';
    const file='ica-export/PNG/'+dir+'/'+part.replace(/(\.(png|jpg))?\.tres$/i,'.png');
    const disk=resolve('data',file);
    await mkdir(dirname(disk),{recursive:true});
    await Promise.all([writeFile(disk,data),add(p,data,type,(active.has(p)?'Kho gốc · ':'Ngoài frame_index · ')+dir.replaceAll('/',' · '),n.replaceAll('_',' '),file,{sheet,region,margin})]);
    if(++count%1000===0)console.log(count,'PNG');
  });
});
console.log('Frames',count);
await parallel(source.filter(x=>/\.(png|jpg)$/i.test(x.path)),4,async({path:p})=>{
  if(known.has(p)){
    const a=known.get(p);
    all.push({id:a.id,source:p,path:'ica-export/'+a.file});return;
  }
  const data=await read(p);
  const atlas=perSheet.has(p),icon=p.startsWith('.build/')||p.includes('/app_icon/');
  const title=basename(p).replace(/\.(png|jpg)$/i,'').replaceAll('_',' ');
  const spine=p.includes('/spine/');
  const group=icon?'Biểu tượng ứng dụng':atlas?'Atlas nguyên tấm':spine?'Spine · '+p.split('/spine/')[1].split('/')[0]:'Ảnh rời';
  const kind=icon?'Icon':!atlas&&!spine&&/(background|_bgr|^bgr_)/i.test(basename(p))?'Background':'UI_UX';
  await add(p,data,kind,'Kho gốc · '+group,title,'I_Ca-5a46fddb.zip/'+p);
});
if(new Set(all.map(x=>x.source)).size!==source.filter(x=>/\.(png|jpg|tres)$/i.test(x.path)).length)throw Error('Missing image source');
if(new Set(items.map(x=>x.path)).size!==items.length)throw Error('Duplicate exported path');
items.sort((a,b)=>a.path.localeCompare(b.path,'en',{numeric:true}));
all.sort((a,b)=>a.source.localeCompare(b.source,'en',{numeric:true}));
const lookup=new Map(all.map(a=>[a.source,a]));
for(const a of issues){
  a.atlasId=lookup.get(a.sheet)?.id;
  a.indexedId=lookup.get(a.indexedSource)?.id;
}
console.log('Invalid regions',issues.length,'indexed',issues.filter(a=>a.indexed).length,'indexed alternatives',issues.filter(a=>a.indexedId).length,'missing from index extraction',[...active].filter(p=>!lookup.get(p)?.id).length);
for(const a of all)if(a.sheet)a.indexed=active.has(a.source);
await writeFile(resolve(out,'art-map.json'),JSON.stringify(all));
await writeFile(resolve(out,'catalog-resource.tmp'),JSON.stringify(items));
await rename(resolve(out,'catalog-resource.tmp'),resolve(out,'catalog-resource.json'));
console.log('Source images and sprites',all.length,'additional records',items.length,'unique previews',done.size);
