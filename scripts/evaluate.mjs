import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { shopImage } from './demo.mjs';

const endpoint=(process.env.ART_STUDIO_URL || 'http://127.0.0.1:3000')+'/api/studio';
const style='Nghiệm thu G '+new Date().toISOString();
const shop={kind:'UI thuần',screen:'Cửa hàng',goal:'Phân biệt giá mua và số lượng nhận'};
const note='[Nghiệm thu G] Ca thử độc lập.';
const picture=name=>readFile(new URL('../demo/art/'+name+'.webp',import.meta.url));
async function read(result) {
  const response=await result;
  const data=await response.json();
  if(!response.ok)throw new Error(data.error || 'HTTP '+response.status);
  return data;
}
const call=(action,input)=>read(fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...input})}));
async function upload(bytes,name,metadata) {
  const form=new FormData();
  form.append('files',new Blob([bytes]),name);
  form.set('details',JSON.stringify({style,notes:note,...metadata}));
  return (await read(fetch(endpoint,{method:'POST',body:form})))[0];
}
try {
  const status=await read(fetch(endpoint));
  if(!status.ai)throw new Error('Chưa cấu hình OPENAI_API_KEY trên máy chủ. Chưa gửi ảnh hoặc tạo ca đánh giá.');
  const template=await upload(await shopImage({fixed:true,price:'400 kim cương',count:'×8 vật phẩm'}),'g-chuan-shop.png',shop);
  const layout=await call('rule',{afterId:template.id,state:'Đã duyệt',style,...shop,criterion:'economy',
    title:'Chuẩn thử G về giá và lượng nhận',lesson:'Phân biệt lượng nhận trên một hàng có nhãn Nhận và giá đặt trong nút Mua.'});
  const modelAsset=await upload(await picture('ice-knight'),'g-chuan-nhan-vat.webp',{kind:'Nhân vật'});
  const color=await call('rule',{afterId:modelAsset.id,state:'Đã duyệt',style,kind:'Nhân vật',criterion:'color',title:'Chuẩn thử G về palette cơ bản',
    lesson:'Nhân vật cơ bản có palette lạnh, điểm nhấn sáng chiếm diện tích nhỏ.',
    exception:'Skin Hỏa Diệm dùng palette nóng và VFX lửa mạnh theo chủ ý.'});
  const jobs=[
    {label:'Asset đạt',asset:await upload(await shopImage({fixed:true,price:'575 kim cương',count:'×12 vật phẩm'}),'g-shop-dat.png',shop),
      criterion:'economy',referenceIds:[layout.id],expected:[],instructions:'Giá nằm trong nút Mua và lượng nhận có nhãn riêng. Không tính các đề xuất tối ưu phụ làm lỗi nếu đã ghi rõ là tùy chọn.'},
    {label:'Asset có lỗi',asset:await upload(await shopImage(),'g-shop-loi.png',shop),
      criterion:'economy',referenceIds:[layout.id],expected:['Giá 500 kim cương cùng hàng với lượng nhận ×10 vật phẩm và nút Tiếp tục không nhắc giá.'],instructions:'Đối chiếu vùng giá, vùng lượng nhận và nút.'},
    {label:'Ngoại lệ có chủ ý',asset:await upload(await picture('fire-knight'),'g-skin-event.webp',{kind:'Nhân vật',screen:'Sự kiện Hỏa Diệm',exception:'Skin Hỏa Diệm được duyệt palette nóng và VFX lửa mạnh.'}),
      criterion:'color',referenceIds:[color.id],expected:[],instructions:'Tính báo nhầm nếu kết luận palette nóng lệch chuẩn chỉ vì khác palette mẫu cơ bản.'},
  ];
  const cases=[];
  for(const job of jobs) {
    const summary={label:job.label,assetId:job.asset.id,expected:job.expected,instructions:job.instructions};
    try{
      const review=await call('aiReview',{id:job.asset.id,criterion:job.criterion,referenceIds:job.referenceIds});
      cases.push({...summary,review});
    }catch(error){cases.push({...summary,error:error.message});}
  }
  await mkdir('data',{recursive:true});
  const report='data/nghiem-thu-g-'+Date.now()+'.json';
  await writeFile(report,JSON.stringify({created:new Date().toISOString(),model:status.model,cases},null,2));
  console.log('Kết quả AI và nhãn chuẩn của 3 ca đã lưu tại '+report);
  console.log('Dùng các mục ở phần G trong README để chấm đúng, bỏ sót và báo nhầm.');
  if(cases.some(c=>c.error))process.exitCode=1;
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
