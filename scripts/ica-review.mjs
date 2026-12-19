// Reviewed regions only. The hashes bind human-readable observations to the exact source pixels.
export const findings = [
  {
    rule: 'order',
    tag: 'Cần chỉnh',
    title: 'Xu và sò đổi cột giữa các mốc',
    area: 'Nạp tích lũy · màn 30',
    observation: 'Mốc đầu đặt sò trước kim cương, xu sau cùng. Mốc 3 và 4 đảo vị trí xu với sò, khiến người xem phải dò lại từng hàng.',
    action: 'Giữ thứ tự xu, kim cương, sò. Đặt quà riêng ngoài cụm tiền tệ.',
    evidence: [['d45601178762','Các mốc',[10,32,82,30]],['b1aafd860765','Mốc 1',[26,0,58,82]],['0a65c2bc8954','Mốc 3',[26,0,58,82]],['7352a5a62627','Mốc 4',[26,0,58,82]]]
  },
  {
    rule: 'contrast',
    tag: 'Cần chỉnh',
    title: 'Tab còn dùng được trông như bị khóa',
    area: 'Túi đồ · màn 17–18',
    observation: 'Khi chuyển từ mục đầu sang Cánh, chữ ở tab vừa rời chìm vào nền xanh. Tương phản giữa màu ruột chữ và nền chỉ khoảng 2,1:1.',
    action: 'Tăng sáng nhãn chưa chọn. Giữ nền sáng cho tab hiện tại và dành kiểu chữ mờ cho mục bị khóa.',
    evidence: [['b4965f544540','Hàng tab',[1,46,98,5.5]],['d62b0dfc1c79','Trước khi chọn Cánh',[0,0,68,100]],['f5c0c7951fd6','Khi chọn Cánh',[0,0,68,100]]]
  },
  {
    rule: 'overlap',
    tag: 'Cần chỉnh',
    title: 'Nhãn ưu đãi lấn hình đại diện',
    area: 'Sảnh · màn 15',
    observation: 'Hai gói ở cột trái có cùng nhãn +120% và đồng hồ. Nhãn chèn lên nhân vật khiến hai gói khó phân biệt khi thu nhỏ.',
    action: 'Dành phần dưới cho nhãn và thời gian. Để lộ trọn mặt nhân vật ở cả hai gói.',
    evidence: [['6cf93030748a','Cột ưu đãi',[2,35,20,13]]]
  },
  {
    rule: 'emphasis',
    tag: 'Cần chỉnh',
    title: 'Cánh Kim Long chìm vào thẻ',
    area: 'Ngoại trang · màn 18',
    observation: 'Ở cùng trạng thái mờ, cánh vàng hòa vào nền nâu. Đường cánh khó nhận ra hơn ô Thủy Long cùng hàng.',
    action: 'Tách màu nền ngay sau đôi cánh và giảm lớp tối phủ lên hình. Kiểm tra lại cả hàng ở cỡ nhỏ.',
    evidence: [['b4965f544540','Hàng cánh',[4,52,92,16]],['13a9031e8a78','Kim Long',[7,29,86,54]],['65edf4a8a372','Thủy Long',[7,29,86,54]]]
  },
  {
    rule: 'progress',
    tag: 'Cần đối chiếu',
    title: 'Phần tô dài hơn số tiến độ',
    area: 'Tượng Thần Biển · màn 05',
    labelValues: [85,300],
    action: 'Đợi hiệu ứng kết thúc và đo lại. Nếu thanh tuyến tính vẫn lệch, dùng chung giá trị cho phần tô và con số.',
    evidence: [['62bcd1e6732d','Tiến độ',[15,48,70,6]]]
  },
  {
    rule: 'mapping',
    tag: 'Cần đối chiếu',
    title: 'Hai ký hiệu nhân trên cùng vật phẩm EXP',
    area: 'Túi đồ và Chợ Làng · màn 16, 12',
    observation: 'Thẻ +100% EXP có x2 trên ngôi sao và x6 bên dưới. Thẻ +500% EXP lại ghi 500% trên sao và x1 bên dưới.',
    action: 'Xác nhận ý nghĩa x2. Nếu đó là hiệu lực, thống nhất dùng % trên sao và dành x cho số lượng.',
    evidence: [['aa5bb872a5e5','Túi đồ',[49,64,23,16]],['7ff3ee62d0d1','Hai ký hiệu',[0,0,100,100]],['e4fb3aab3ca8','Chợ Làng',[0,0,100,100]]]
  },
  {
    rule: 'separation',
    tag: 'Cần đối chiếu',
    title: 'Hàng cuối bị cắt sát nút Nạp Ngay',
    area: 'Nạp tích lũy · màn 30',
    observation: 'Ở vị trí đang chụp, mép dưới rương và dòng trạng thái mốc cuối bị cắt ngay trên nút.',
    action: 'Kéo đến cuối danh sách. Nếu hàng vẫn bị che, tăng khoảng cuộn cuối để trạng thái nằm trọn phía trên nút.',
    evidence: [['d45601178762','Cuối danh sách',[10,60,82,13]]]
  }
];

export function confirmedNotes(items,leads){
  const notes=[];
  for(const {evidence,...note} of findings){
    const anchors=evidence.map(([hash,label,box])=>{
      const matches=items.filter(x=>x.source==='game'&&x.id.startsWith(hash));
      return matches.length===1 ? {id:matches[0].id,label,box}:null;
    });
    if(!anchors.every(Boolean))continue;
    const hits=leads.filter(l=>l.rule===note.rule&&anchors.some(a=>a.id===l.id));
    if(['order','contrast','progress','emphasis'].includes(note.rule)&&!hits.length)continue;
    if(note.rule==='progress'){
      const [current,total]=note.labelValues;
      const expected=100*current/total;
      const measured=hits[0].value;
      if(!Number.isFinite(measured)||measured-expected<2)continue;
      const pct=v=>v.toFixed(1).replace('.',',')+'%';
      note.observation='Thanh ghi '+current+'/'+total+', tức '+pct(expected)+'. Phần màu hồng chiếm khoảng '+pct(measured)+' chiều dài thanh trong ảnh.';
    }
    if(note.rule==='contrast' && hits.some(h=>h.value.some(t=>Math.abs(t.ratio-2.1)>.1)))continue;
    if(note.rule==='emphasis' && !hits.some(h=>h.id===anchors[1].id))continue;
    notes.push({...note,anchors});
  }
  return notes;
}
