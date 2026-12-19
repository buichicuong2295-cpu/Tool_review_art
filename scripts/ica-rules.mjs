// Measurements are review leads. Only a human/visual check may promote them to a finding.
import sharp from 'sharp';

export const rules = {
  progress: 'Độ dài phần tô phải khớp số hiện trên cùng thanh. Loại thanh đang chạy, bị che hoặc có mốc phi tuyến.',
  order: 'Các loại thưởng lặp lại trong cùng danh sách giữ thứ tự tương đối. Bỏ qua vật phẩm riêng của từng mốc.',
  contrast: 'So chữ với mặt ngay dưới chữ, theo cùng trạng thái. Tách nhãn khả dụng khỏi trạng thái khóa.',
  emphasis: 'Ở cỡ nhỏ, hình phân biệt từng lựa chọn phải đọc được trước dấu phụ lặp lại. So cùng loại thẻ và cùng trạng thái.',
  scale: 'So vùng hình thực sự nhìn thấy giữa các ô cùng vai trò. Tách lề trong suốt và vật thể có dáng dài.',
  overlap: 'Che thử lớp đếm ngược, huy hiệu hoặc số lượng. Kiểm tra dấu hiệu nhận diện nào biến mất khi đặt lớp đó trở lại.',
  mapping: 'Cùng một lợi ích cần dùng cách biểu đạt số nhất quán trong cùng nhóm. Phân biệt hệ số và số lần dùng.',
  separation: 'Ở kích thước hiển thị, kiểm tra khoảng hở giữa các nhóm dữ liệu. Phân biệt ranh giới nội dung với mép vùng cuộn.',
};

const median = a => {
  const sorted=a.slice().sort((a,b)=>a-b);
  return (sorted[Math.floor((a.length-1)/2)]+sorted[Math.floor(a.length/2)])/2;
};
const round = n => Math.round(n*100)/100;
const linear = v => v<=10 ? v/3294.6 : ((v/255+.055)/1.055)**2.4;
const luminance = ([r,g,b]) => .2126*linear(r)+.7152*linear(g)+.0722*linear(b);
const ratio = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const pixels = async image => {
  const {data,info:{width:w,height:h}}=await image.toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {w,h,data};
};
function region({w,h,data},x,y,width,height) {
  const out=[];
  for(let j=Math.round(y*h);j<Math.round((y+height)*h);j++){
    for(let i=Math.round(x*w);i<Math.round((x+width)*w);i++){
      const p=(j*w+i)*4;
      if(data[p+3]>=200) out.push([data[p],data[p+1],data[p+2]]);
    }
  }
  return out;
}

// Detect a pink fill adjacent to a purple track. Median across several scan lines
// avoids shifting the boundary on a bevel, antialiased edge or overprinted digits.
export function fillPercent({data,w,h}) {
  const rows=[];
  for(let y=0;y<h;y++){
    let start=-1,last=-1,end=-1,track=0,run=0;
    for(let x=0;x<w;x++){
      const i=4*(y*w+x),r=data[i],g=data[i+1],b=data[i+2];
      if(r>190 && g<100 && b>165 && data[i+3]>200 && !track){
        if(x-last>2)start=-1;
        if(start<0)start=x;
        last=x;
      } else if(last>=0 && b>65 && b<155 && g<55 && r>38 && r<125 && b>r && data[i+3]>200){
        if(last-start<w*.08 || (!track && x-last>4))continue;
        if(++run>=5)end=x;
        track++;
      } else run=0;
    }
    if(start>=0 && last-start>w*.08 && end-start>w*.56 && track>w*.22 && end-last>=track)
      rows.push(100*(last-start+1)/(end-start+1));
  }
  return rows.length>=5 ? round(median(rows)) : null;
}

// Interior patches in the four possible reward columns of the cumulative top-up card.
function rewards(img){
  return Array.from({length:4},(_,i)=>{
    const a=region(img,.309+.136*i,.14,.083,.26);
    if(!a.length)return null;
    const share=f=>a.filter(([r,g,b])=>f(r,g,b)).length/a.length;
    if(share((r,g,b)=>r>210&&g>120&&b<100)>.38 && share((r,g,b)=>r>200&&g<130&&b<65)<.09)return 'xu';
    if(share((r,g,b)=>r>135&&b>205&&g+50<r)>.32)return 'kim cương';
    if(share((r,g,b)=>r>150&&b>220&&g+46>=r&&b>g+10)>.30)return 'sò';
    return null;
  }).filter(Boolean);
}

// Use the most frequent solid colours, not extremes from highlights or the border.
function colours(samples) {
  const counts=new Map();
  for(const rgb of samples){
    const key=rgb.join(',');
    counts.set(key,(counts.get(key)||0)+1);
  }
  return [...counts].filter(([,n])=>n>=samples.length*.035)
    .sort((a,b)=>b[1]-a[1]).map(([k])=>k.split(',').map(Number));
}
function tabMeasurements(img,n){
  const out=[];
  for(let i=0;i<n;i++){
    const text=colours(region(img,(i+.18)/n,.32,.64/n,.40));
    const bg=colours(region(img,(i+.22)/n,.16,.56/n,.085))[0];
    if(!bg)continue;
    const ink=text.find(c=>c[2]>185 && c[1]>100 && c[0]<45 && c[2]-c[1]>55);
    if(ink)out.push({column:i+1,ink,bg,ratio:round(ratio(luminance(ink),luminance(bg)))});
  }
  return out;
}

function cardDetail(img){
  const light=region(img,.12,.33,.76,.43).map(luminance).sort((a,b)=>a-b);
  if(!light.length)return null;
  return round(ratio(light[Math.floor(.96*light.length)],light[Math.floor(.04*light.length)]));
}
function alphaBounds(img){
  const {w,h,data}=img;
  let x0=w,y0=h,x1=-1,y1=-1,area=0;
  for(let i=3;i<data.length;i+=4){
    if(data[i]<128)continue;
    const p=(i-3)/4,x=p%w,y=Math.floor(p/w);
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);area++;
  }
  return {visible:round(area/(w*h)),width:x1<0?0:x1-x0+1,height:y1<0?0:y1-y0+1};
}

export async function measure(item,input) {
  const name=item.path.split('/').at(-1);
  const image=()=>sharp(input).autoOrient();
  const size=item.kind==='Icon'?40:item.kind==='Screen_game'?360:96;
  const preview=await pixels(image().resize(size,item.kind==='Screen_game'?undefined:size,{fit:'inside'}));
  const result={id:item.id,path:item.path,preview:[preview.w,preview.h],...alphaBounds(preview)};
  if(item.kind==='Screen_game'||/thanh_tien_do/.test(name)){
    const img=await pixels(image());
    result.pinkFill=fillPercent(img);
  }
  if(/slot_moc_\d+\./.test(name))result.order=rewards(await pixels(image()));
  if(/thanh_tab_(chinh|ngoai_trang)_/.test(name))
    result.tabs=tabMeasurements(await pixels(image()),name.includes('ngoai_trang')?6:3);
  const group=name.match(/^slot_(canh|duoi|sung|ngoc)_/);
  if(group && item.path.includes('/Tui_do_va_ngoai_trang/')){
    result.group=group[1];
    result.detail=cardDetail(preview);
  }
  return result;
}

export function detect(rows) {
  const leads=[];
  const flag=(rule,row,value)=>leads.push({rule,id:row.id,path:row.path,value});
  for(const row of rows){
    // No OCR assumption. Unread labels require a comparison with the original frame.
    if(row.pinkFill!=null)flag('progress',row,row.pinkFill);
    if(row.tabs?.some(t=>t.ratio<2.5))flag('contrast',row,row.tabs);
    if(row.group && row.detail){
      const peers=rows.filter(x=>x.group===row.group&&x.detail);
      if(peers.length>=4){
        const typical=round(median(peers.map(x=>x.detail)));
        if(row.detail-1<(typical-1)*.55)flag('emphasis',row,{detail:row.detail,typical});
      }
    }
    if(row.preview && row.visible>0 && Math.max(row.width,row.height)<.72*Math.max(...row.preview))
      flag('scale',row,row.visible);
    if(row.order?.length>=3 && new Set(row.order).size===row.order.length){
      const peers=rows.filter(p=>p.order?.length===row.order.length&&p.order.every(v=>row.order.includes(v))&&new Set(p.order).size===p.order.length);
      const other=peers.find(o=>o.order.join()!==row.order.join()&&peers.filter(p=>p.order.join()===o.order.join()).length>peers.length/2);
      if(other)flag('order',row,{order:row.order,typical:other.order});
    }
  }
  return leads;
}
