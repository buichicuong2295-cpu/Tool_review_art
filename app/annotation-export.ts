import { findingCategory, findingCategoryLabels, type Asset, type Box, type Finding, type FindingDemoPlan } from '../lib/domain';

export type ReportFinding = { finding:Finding; number:number };

export async function downloadAnnotations(asset:Asset, sourceUrl:string, findings:ReportFinding[], demo?:FindingDemoPlan) {
  const image=new Image();
  image.src=sourceUrl;
  await image.decode();
  const canvas=document.createElement('canvas');
  const drawing=canvas.getContext('2d');
  if(!drawing)throw new Error('Không mở được khung xuất ảnh.');
  const ctx:CanvasRenderingContext2D=drawing;

  const margin=30, header=99, column=485, gap=26;
  const scaleArt=Math.min(680/asset.width,1100/asset.height,3);
  const artWidth=Math.max(1,Math.round(asset.width*scaleArt)),artHeight=Math.max(1,Math.round(asset.height*scaleArt));
  const width=margin*2+artWidth+gap+column;
  const columnX=margin+artWidth+gap;
  const textWidth=column-34;
  const font=(size:number,weight=400)=>{ctx.font=`${weight} ${size}px "Segoe UI", Arial, sans-serif`;};
  function wrap(text:string,size:number,weight=400,maxWidth=textWidth) {
    font(size,weight);
    return text.split(/\r?\n/).flatMap(paragraph=>{
      const rows:string[]=[];
      let row='';
      for(const word of paragraph.trim().split(/\s+/)){
        const candidate=row?row+' '+word:word;
        if(ctx.measureText(candidate).width<=maxWidth){row=candidate;continue;}
        if(row)rows.push(row);
        row='';
        for(const letter of word){
          if(row&&ctx.measureText(row+letter).width>maxWidth){rows.push(row);row='';}
          row+=letter;
        }
      }
      if(row)rows.push(row);
      return rows;
    });
  }

  const entries=findings.map(({finding:f,number})=>{
    const category=findingCategory(f);
    const color={fix:'#ffb471',suggestion:'#ff8cae',keep:'#78e5a0',unclassified:'#b5c4d2'}[category];
    const kind=findingCategoryLabels[category];
    const heading=wrap(f.region?.label||'Toàn ảnh',18,700);
    const sections=[
      {label:'Quan sát',value:f.observation},
      {label:'Cách chỉnh',value:f.action},
      {label:'Kiểm tra lại',value:f.verify},
    ].filter(section=>section.value).map(section=>({...section,rows:wrap(section.value,16)}));
    const height=46+heading.length*23+sections.reduce((sum,s)=>sum+29+s.rows.length*22,0);
    return {finding:f,number,color,kind,heading,sections,height};
  });
  const caption=demo?.note?wrap(demo.note,16,400,artWidth):[];
  const imageColumnHeight=artHeight+(caption.length?16+caption.length*22:0);
  const notesHeight=entries.reduce((sum,e)=>sum+e.height+12,0);
  const height=header+Math.max(imageColumnHeight,notesHeight)+margin;
  const exportScale=Math.min(1,8192/height);
  canvas.width=Math.ceil(width*exportScale);
  canvas.height=Math.ceil(height*exportScale);
  ctx.scale(exportScale,exportScale);
  ctx.textBaseline='top';
  function text(value:string,x:number,y:number,size:number,color:string,weight=400){
    font(size,weight);
    ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }
  function rect(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function pixelBox(b:Box) {
    return {x:margin+b.x*artWidth,y:header+b.y*artHeight,w:b.w*artWidth,h:b.h*artHeight};
  }

  rect(0,0,width,height,'#10171e');
  text(demo?'Demo có chú thích':'Chú thích chỉnh sửa',margin,22,27,'#f3f7fa',700);
  text(wrap(`${asset.name} · ${asset.version}`,16,400,width-margin*2)[0]||asset.version,margin,60,16,'#b5c5d1');
  rect(margin,header,artWidth,artHeight,'#263039');
  ctx.drawImage(image,margin,header,artWidth,artHeight);
  if(demo){
    const old=pixelBox(demo.source), next=pixelBox(demo.target);
    const radius=(b:typeof old)=>demo.shape==='rounded'?Math.min(b.w*.14,b.h*.36):0;
    ctx.beginPath();
    ctx.roundRect(old.x,old.y,old.w,old.h,radius(old));
    ctx.fillStyle='#151c27';
    ctx.fill();
    if(old.w>=85&&old.h>=30)text('Vị trí cũ',old.x+8,old.y+6,13,'#d2dce3');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(next.x,next.y,next.w,next.h,radius(next));
    ctx.clip();
    ctx.drawImage(image,demo.source.x*image.naturalWidth,demo.source.y*image.naturalHeight,
      demo.source.w*image.naturalWidth,demo.source.h*image.naturalHeight,next.x,next.y,next.w,next.h);
    ctx.restore();
    caption.forEach((row,i)=>text(row,margin,header+artHeight+13+i*22,16,'#b5c5d1'));
  }

  let cardY=header;
  for(const item of entries){
    const label=String(item.number);
    const marked=demo?.target||item.finding.region;
    if(marked){
      const {x,y,w,h}=pixelBox(marked);
      ctx.strokeStyle=item.color;
      ctx.lineWidth=2;
      ctx.strokeRect(x,y,w,h);
      const numberW=Math.max(26,label.length*10+13);
      const markX=Math.max(margin,Math.min(x+2,margin+artWidth-numberW));
      const markY=Math.max(header,Math.min(y+2,header+artHeight-24));
      rect(markX,markY,numberW,24,item.color);
      text(label,markX+6,markY+3,15,'#151c27',700);
    }
    rect(columnX,cardY,column,item.height,'#212d37');
    rect(columnX,cardY,4,item.height,item.color);
    text(`${label}  ${item.kind} · ${item.finding.state}`,columnX+16,cardY+12,15,item.color,700);
    let lineY=cardY+36;
    for(const row of item.heading){text(row,columnX+16,lineY,18,'#f3f7fa',700);lineY+=23;}
    for(const section of item.sections){
      lineY+=6;
      text(section.label,columnX+16,lineY,15,'#a9d4cf',700);
      lineY+=23;
      for(const row of section.rows){text(row,columnX+16,lineY,16,'#f0f3f5');lineY+=22;}
    }
    cardY+=item.height+12;
  }

  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Chưa xuất được ảnh chú thích.');
  const permalink=URL.createObjectURL(blob);
  const link=document.createElement('a');
  const name=asset.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').slice(0,90)||'artwork';
  link.href=permalink;
  link.download=`${name}-${demo?'demo-':''}chu-thich.png`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(permalink),30000);
}
