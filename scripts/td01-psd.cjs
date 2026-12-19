const fs=require('fs'),path=require('path'),sharp=require('sharp'),assert=require('assert');
const base=path.resolve(__dirname,'../work/TD01'), inset=process.argv.includes('--inset');
const dir=inset?path.join(base,'Can-le'):base;
const {writePsdBuffer,readPsd,initializeCanvas}=require(path.join(base,'export-tools/node_modules/ag-psd'));
const data=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)});
initializeCanvas(()=>{throw Error('use raw data')},data);
const read=async key=>sharp(path.join(dir,'layers',key+'.png')).ensureAlpha().raw().toBuffer();
const group=(name,children,hidden=false)=>({name,children:children.filter(Boolean),hidden,opened:false});
async function layer(key,name,rect=[0,0,450,800],type){
 const src=await read(key.startsWith('@')?key.slice(1):'part_'+key);
 let left=450,top=800,r=0,b=0;
 for(let y=rect[1];y<rect[3];y++)for(let x=rect[0];x<rect[2];x++)if(src[(450*y+x)*4+3]){
   left=Math.min(left,x);top=Math.min(top,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
 }
 if(!r){console.log('empty',key);return}
 const imageData=data(r-left,b-top);
 for(let y=top;y<b;y++)imageData.data.set(src.subarray((450*y+left)*4,(450*y+r)*4),(y-top)*(r-left)*4);
 const result={name,top,left,imageData};
 if(type){
   const [size,y,color]=type;
   result.text={text:name,transform:[1,0,0,1,inset?294:295,y],shapeType:'point',pointBase:[0,0],antiAlias:'smooth',
    style:{font:{name:'UVNNhanNang'},fontSize:size,fillColor:{r:color>>16,g:(color>>8)&255,b:color&255}},
    paragraphStyle:{justification:'center'}};
 }
 return result;
}
async function run(){
 const cards=[];
 for(const [,node,,name] of require('../data/ica-export/raw/inventory/inventory_tip.json').filter(a=>a[1].endsWith('_textName'))){
   const id=node.split('/item_')[1].split('/')[0],k='card_'+id;
   const pieces=[];
   for(const [suffix,label] of [['','Nền thẻ'],['_icon','Icon'],['_label','Tên'],['_count','Số lượng'],['_cover','Lớp phủ'],['_add','Nút cộng']]){
     if(fs.existsSync(path.join(dir,'layers','part_'+k+suffix+'.png')))pieces.push(await layer(k+suffix,label));
   }
   cards.push(group(name,pieces));
 }
 const hint=group('TD01 · Gợi ý mới',[
   await layer('hint',inset?'Khung trong · R10 · Lề 8 px':'Nền gợi ý'),
   await layer('line0','Cách nhận',undefined,[16.9,inset?156:157,0xffed71]),
   await layer('line1','Chỉ có trong sự kiện đặc biệt.',undefined,[15.5,inset?187:189,0xffffff]),
   await layer('line2','Chạm để xem lại mô tả',undefined,[13.4,inset?217:224,0xa6edff])
 ]);
 hint.opened=true;
 const children=[
   group('Nền và tiêu đề',[await layer('bg','Nền chính'),await layer('bg_preview','Nền phía trên'),await layer('title','Túi đồ')]),
   group('Danh sách vật phẩm',[await layer('grid','Khung danh sách'),...cards]),
   await layer('nav','Thanh điều hướng'),
   group('Vật phẩm đang chọn',[await layer('_imgIconBase','Khung icon',[0,0,450,202]),await layer('_imgIcon','Icon'),
      await layer('_imgIconBase','Nút cộng',[0,202,82,260]),await layer('_imgIconBase','Nút mũi tên',[82,202,171,260]),
      await layer('info',inset?'Khung ngoài · R18':'Khung thông tin'),await layer('_txtName',inset?'Bomb':'Tên vật phẩm',undefined,inset?[21.1,120,0xfff629]:null)]),
   group('Mô tả ban đầu',[await layer('description','Nội dung mô tả')],true),
   group('Bong bóng cũ',[await layer('old_frame','Khung'),await layer('old_text','Chữ')],true),
   hint,
   group('Đối chiếu · Màn gốc',[await layer('@inventory_tip','Ảnh gốc')],true)
 ];
 const open=await read('open');
 const guides=[...[161,169,294,419,427].map(location=>({location,direction:'vertical'})),
   ...[92,132,235,243].map(location=>({location,direction:'horizontal'}))];
 const imageResources=inset?{gridAndGuidesInformation:{guides}}:{};
 const buffer=writePsdBuffer({width:450,height:800,children,imageResources,imageData:{width:450,height:800,data:open}});
 const check=readPsd(buffer,{useImageData:true});
 if(inset)assert.deepStrictEqual(check.imageResources.gridAndGuidesInformation.guides,guides);
 assert(Buffer.from(check.imageData.data).equals(open));
 let count=0,types=0;
 const pixels=Buffer.alloc(450*800*4);
 function flatten(nodes,hide=false){for(const layer of nodes){
   if(layer.children){flatten(layer.children,hide||layer.hidden);continue}
   count++;if(layer.text)types++;
   if(hide||layer.hidden)continue;
   const {data:p,width:w,height:h}=layer.imageData;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,o=((y+layer.top)*450+x+layer.left)*4;
    for(let j=0;j<3;j++)pixels[o+j]=Math.round((p[i+j]*p[i+3]+pixels[o+j]*(255-p[i+3]))/255);
    pixels[o+3]=255;
   }
 }}
 flatten(check.children);
 let error=0;for(let i=0;i<open.length;i++)error+=Math.abs(open[i]-pixels[i]);
 console.log('layers',count,'text',types,'average delta',error/open.length);
 assert(types===(inset?4:3)&&cards.length===12);
 await sharp(pixels,{raw:{width:450,height:800,channels:4}}).png().toFile(path.join(dir,'PSD-check.png'));
 fs.writeFileSync(path.join(dir,inset?'TD01-Can-le.psd':'TD01-Tui-do.psd'),buffer);
}
run();
