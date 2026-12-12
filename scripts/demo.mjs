import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const base=process.env.ART_STUDIO_URL || 'http://127.0.0.1:3000';
const api=base+'/api/studio';
const art=new URL('../demo/art/',import.meta.url);
const style='Eclipse 2';
async function json(req) {
  const res=await req;
  const value=await res.json();
  if(!res.ok)throw new Error(value.error || JSON.stringify(value));
  return value;
}
const call=(action,data)=>json(fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})}));
const original=async file=>readFile(new URL(file+'.webp',art));
async function add(bytes,filename,details){
  const form=new FormData();
  form.set('files',new Blob([bytes],{type:'image/'+(filename.endsWith('.png')?'png':'webp')}),filename);
  form.set('details',JSON.stringify({game:'2.4.0',style,...details}));
  return (await json(fetch(api,{method:'POST',body:form})))[0];
}
const bounds=(label,kind,x,y,w,h)=>({label,kind,x,y,w,h});
const addRegion=(asset,region)=>call('region',{id:asset.id,region});
const saveRule=(after,params)=>call('rule',{afterId:after.id,style,authorNote:after.notes,state:'Đã duyệt',...params});
export async function shopImage({fixed=false,price='500 kim cương',count='×10 vật phẩm'}={}) {
  const base=await sharp(await original('crystal-shop')).resize(860,500,{fit:'cover',position:'attention'}).png().toBuffer();
  const panels=Buffer.from(`<svg width="860" height="500" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:'Segoe UI','Arial',sans-serif}</style>
    <rect x="0" y="0" width="860" height="69" fill="#161228" fill-opacity=".96"/><text x="40" y="43" font-size="28" font-weight="bold" fill="#ffe1aa">CỬA HÀNG PHA LÊ</text>
    <rect x="155" y="335" width="550" height="140" rx="14" fill="#21152d" fill-opacity=".98" stroke="#b58c53" stroke-width="2"/>
    ${fixed?`<text x="190" y="380" fill="#e4d9fa" font-size="25">Nhận ${count}</text><rect x="182" y="401" width="495" height="49" rx="9" fill="#53317a" stroke="#aa85ee"/>
      <text x="428" y="433" fill="#ffffff" text-anchor="middle" font-weight="bold" font-size="23">Mua · ${price}</text>`:
      `<text x="190" y="393" fill="#7e6594" font-size="25">${price}</text><text x="461" y="393" fill="#e4d9fa" font-size="25">${count}</text>
      <rect x="333" y="415" width="191" height="36" rx="8" fill="#5c3479"/><text x="429" y="439" fill="#eee5f7" text-anchor="middle" font-size="20">Tiếp tục</text>`}
  </svg>`);
  return sharp(base).composite([{input:panels}]).png().toBuffer();
}
export async function uiImage({fixed=false}={}) {
  const base=await sharp(await original('ice-knight')).resize(860,500,{fit:'cover',position:'attention'}).png().toBuffer();
  const ui=Buffer.from(`<svg width="860" height="500" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:'Segoe UI','Arial',sans-serif}</style>
    <rect width="860" height="55" fill="#111827" fill-opacity=".92"/><text x="30" y="35" font-size="23" font-weight="bold" fill="#e1f5ff">CHỌN TƯỚNG</text>
    <rect x="24" y="88" width="220" height="218" rx="12" fill="#111b33" fill-opacity=".9" stroke="#607f9c"/>
    <text x="46" y="132" font-size="23" fill="#e6f7ff">Hiệp sĩ băng</text><text x="46" y="180" fill="#a9c6e4" font-size="18">Tấn công · 84</text>
    <text x="46" y="217" fill="#a9c6e4" font-size="18">Phòng thủ · 69</text>
    ${fixed?'':'<path d="M646 489 L673 361 L714 406 L747 369 L763 486 Z" fill="#b3f7ff" fill-opacity=".94"/>'}
    <rect x="589" y="402" width="238" height="55" rx="9" fill="${fixed?'#205a80':'#bef0fa'}" fill-opacity="${fixed?'1':'.78'}" stroke="#a9dff1" stroke-width="2"/>
    <text x="708" y="437" text-anchor="middle" fill="${fixed?'#e8fbff':'#4c8393'}" font-size="24" font-weight="bold">Vào trận</text></svg>`);
  return sharp(base).composite([{input:ui}]).png().toBuffer();
}
export async function fixtures(directory) {
  const {mkdir,writeFile}=await import('node:fs/promises');
  await mkdir(directory,{recursive:true});
  const list = {
    'shop-loi.png':await shopImage(),'shop-dat.png':await shopImage({fixed:true,price:'575 kim cương',count:'×12 vật phẩm'}),
    'ui-nhan-vat.png':await uiImage(),'ui-nut-dat.png':await uiImage({fixed:true}),
    'shop-moi.png':await shopImage({price:'650 kim cương',count:'×15 vật phẩm'}),
    'skin-event.webp':await original('fire-knight'),
  };
  await Promise.all(Object.entries(list).map(([name,bytes])=>writeFile(directory+'/'+name,bytes)));
}
async function seed(){
  const state=await json(fetch(api));
  if(state.assets.some(a=>a.notes.includes('[Demo Art Studio]'))){console.log('Workspace đã có dữ liệu demo.');return;}
  const e='[Demo Art Studio] ';
  const elixir=await add(await original('elixir'),'elixir.webp',{name:'Bình mana Lam Nguyệt',kind:'Vật thể',screen:'Túi đồ',notes:e+'Giữ ánh sáng viền xanh ở cổ chai.',date:'2026-11-18'});
  const fire=await add(await original('fire-knight'),'fire-knight.webp',{name:'Vệ Binh Hỏa Diệm',kind:'Nhân vật',screen:'Sự kiện Hỏa Diệm',notes:e+'Skin sự kiện với palette đỏ vàng.',exception:'Skin sự kiện cho phép palette ấm và VFX lửa mạnh.',date:'2026-11-21'});
  const forest=await add(await original('moonwood'),'moonwood.webp',{name:'Rừng Ánh Trăng',kind:'Background',screen:'Chương 4 · Rừng đêm',date:'2026-11-22',notes:e+'Mở lối dẫn thị giác qua khoảng sáng chính giữa.'});
  const gems=await add(await original('emeralds'),'emeralds.webp',{name:'Biểu tượng Ngọc Lục Bảo',kind:'Icon',screen:'Túi đồ',date:'2026-11-24',displayWidth:64,displayHeight:64,notes:e+'Giữ cạnh cắt lớn đủ rõ ở 64 px.'});
  const shop=await add(await shopImage(),'shop-before.png',{name:'Thẻ vật phẩm · Cửa hàng',kind:'UI thuần',screen:'Cửa hàng',goal:'Nhận biết giá mua và số lượng nhận',date:'2026-11-26',displayWidth:390,displayHeight:227,notes:e+'Mẫu thử giá 500 kim cương và ×10 vật phẩm.'});
  const layout=await addRegion(shop,bounds('Khung thẻ','UI thuần',.18,.67,.64,.28));
  const price=await addRegion(shop,bounds('Giá mua','UI thuần',.215,.73,.28,.07));
  await addRegion(shop,bounds('Phần thưởng','UI thuần',.52,.73,.27,.07));
  const ui=await add(await uiImage(),'character-screen.png',{name:'Màn chọn tướng · Hiệp Sĩ Băng',kind:'UI có nhân vật',screen:'Chọn tướng',goal:'Xem chỉ số và vào trận',date:'2026-11-28',displayWidth:390,displayHeight:227,notes:e+'Thử khoanh nhân vật hoặc nút vào trận.'});
  await addRegion(ui,bounds('Hiệp sĩ băng','Nhân vật',.31,.12,.42,.69));
  const button=await addRegion(ui,bounds('Vào trận','UI thuần',.685,.80,.278,.116));
  await addRegion(ui,bounds('Panel chỉ số','UI thuần',.028,.176,.256,.44));
  const approved=await add(await original('ice-knight'),'ice-knight.webp',{name:'Hiệp Sĩ Băng · Concept',kind:'Nhân vật',screen:'Chọn tướng',date:'2026-11-29',notes:e+'Dáng gươm và áo choàng tách khỏi silhouette.'});
  await call('finalize',{id:approved.id,reason:'Silhouette tách rõ vào nền trung tính.',lessons:[{criterion:'shape',title:'Tách silhouette nhân vật và trang bị',lesson:'Giữ shape áo choàng và lưỡi kiếm thành hai mảng riêng để đọc dáng.',scope:'Nhân vật cơ bản',kind:'Nhân vật',approve:true}]});
  await call('finalize',{id:gems.id,reason:'Đọc được mặt cắt ngọc ở 64 px.',lessons:[{criterion:'icon',title:'Mặt cắt ngọc ở kích thước game',scope:'Icon nguyên liệu',kind:'Icon',approve:true}]});
  await saveRule(shop,{criterion:'layout',title:'Khung và lề của thẻ vật phẩm',kind:'UI thuần',screen:'Cửa hàng',regionId:layout.id,scope:'Lề thẻ cửa hàng',lesson:'Dành lề ổn định cho thông tin trên thẻ. Chỉ duyệt bố cục khung.'});
  const issue=await call('review',{id:shop.id,regionId:price.id,criterion:'economy',finding:{outcome:'Cần xem lại',priority:'Cao',observation:'Giá 500 kim cương cùng hàng với ×10 vật phẩm. Nút Tiếp tục không nhắc lại đây là giá mua.',impact:'Khó quét nhanh giá và số lượng nhận.',action:'Đưa giá vào nút Mua và đặt lượng nhận trên một hàng riêng.',verify:'Kiểm tra hai nội dung ở preview 390 px.'}});
  await call('finding',{reviewId:issue.id,findingId:issue.findings[0].id,reason:'Căn cứ vào vị trí hai cụm thông tin trên thẻ.'});
  await call('review',{id:ui.id,regionId:button.id,criterion:'contrast',finding:{outcome:'Cần xem lại',priority:'Vừa',observation:'Mảng pha lê sáng ngay sau cạnh dưới nút làm ranh giới của nút bị chìm.',hypothesis:'Cần thử nghiệm để biết người chơi mất bao lâu để tìm nút.',impact:'Hành động Vào trận khó nổi bật khi lướt nhanh.',action:'Hạ sáng hoặc dịch mảng sáng ra xa mép nút.',verify:'Xem lại toàn màn ở chiều rộng 390 px.'}});
  await call('asset',{id:fire.id,stage:'Đang sửa'});
  await call('link',{id:approved.id,assetId:ui.id,role:'Screenshot ngữ cảnh'});
  await call('link',{id:elixir.id,assetId:forest.id,role:'Background'});
  console.log('Đã tạo 7 asset demo, 3 mẫu theo tiêu chí và 2 góp ý.');
}
const direct=process.argv[1] && new URL('file:///'+process.argv[1].replaceAll('\\','/')).pathname.endsWith('/scripts/demo.mjs');
if(direct){
  if(process.argv[2]==='--fixtures')await fixtures(process.argv[3] || 'data/fixtures');
  else await seed();
}
