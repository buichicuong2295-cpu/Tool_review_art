// Bind findings to the reviewed image bytes. A revision requires another review.
const captures={
  popup:'4754a69bbb4b2b0e3595afe746cdb11acbac76842fbba6bdc56a3056eefe7b67',
  list:'266c563b3fb1fd54aca62437a7fbbd94300b7307d4b96fb133b5eb6c962270d1',
  outfit:'8aeae7c1987537cb2c5cab6a1bfdf85462028f3f3beb4fc374ce61d6b2f8d20b',
  tip:'ee1e95d330511bd11c9d5c35375a676bab37eb9ff9158358f30c773f4f3daba3',
  trial:'ef424c2b6bc038b104a2286f3f28edde294566d5f2f6270674011e12bbdb7dbe',
  hourglass:'f4e40e905f06ba976f7b0ec13e5cf60ddb67c0da72805288b14bd93da019aead'
};
const at=(key,label,box)=>({id:captures[key],label,box});
const drafts=[
  ['TD01','P1','UI · QA01-04','Gợi ý từ nút cộng che phần mô tả',
    'Mép phải bong bóng phủ lên đầu các dòng mô tả. Hai lớp chữ trắng chạm nhau.',
    'Đặt gợi ý trong vùng mô tả khi mở, tạm ẩn nội dung cũ và giữ mũi chỉ về nút cộng.',
    'Mở rồi đóng gợi ý ở 450 × 800. Mỗi lần chỉ thấy một lớp chữ và mô tả cũ hiện lại khi đóng.',
    [at('tip','Gợi ý đang mở',[5,16,58,14])]],
  ['TD02','P1','UI · Vật phẩm và Ngoại trang','Lớp phủ làm chìm tên và hình trên thẻ',
    'Ở hàng cuối Vật phẩm và hai thẻ bên phải Ngoại trang, nút cộng nổi rõ nhưng tên xanh đậm gần chìm vào nền.',
    'Thử giảm độ tối của lớp phủ chung và đặt tên lên trên lớp phủ. Giữ dấu cộng để phân biệt trạng thái.',
    'So hai trạng thái cạnh nhau. Đọc được Hồng Tâm và Ngưu Ma Vương mà vẫn phân biệt được thẻ có dấu cộng.',
    [at('list','Hàng có dấu cộng',[4,71,92,19]),at('outfit','Hai trạng thái cạnh nhau',[27,57,69,19])]],
  ['TD03','P2','UI · IMG_5028','Nhãn “Đang thử” che thân Khủng Long Dino',
    'Dải chữ ngang che phần thân và tay nhân vật ở thẻ thứ ba, trong khi chân thẻ còn chỗ trống.',
    'Chuyển nhãn xuống chân thẻ, bên phải ký hiệu vô cực. Giữ màu sáng của nhãn.',
    'Kiểm tra ở lưới bốn cột. Nhãn không chạm chân nhân vật hoặc ký hiệu thời hạn.',
    [at('trial','Hàng đầu · cột 3',[49,53,25,15])]],
  ['TD04','P2','Icon · Lâu Hơn','Dấu cộng trên đồng hồ cát giống nút trên thẻ',
    'Ở cỡ 40 px, dấu cộng xanh chiếm góc dưới phải của đồng hồ cát. Nút thêm trên thẻ cũng dùng đúng màu và vị trí này.',
    'Giữ đồng hồ cát và thử thay dấu cộng nổi bằng một nét kéo dài thời gian ôm theo đồng hồ.',
    'So ở 40 px và trong lưới. Dấu hiệu tăng thời gian cần dễ nhận ra và khác nút thêm thật.',
    [at('hourglass','Icon gốc · Lâu Hơn'),at('list','Icon và nút thêm ở hàng dưới',[50,54,23,36])]],
  ['TD05','P2','UI · QA01-01','Khoảng trống dưới sáu phần quà lộ lưới phía sau',
    'Hai hàng quà kết thúc ở khoảng y = 480 px nhưng khung kéo đến y = 707 px. Các ô Túi đồ vẫn hiện qua phần trống.',
    'Giữ lưới ba cột. Với sáu món, thu chiều cao khung theo hai hàng và tăng độ che nền trong khung.',
    'Thử danh sách ít và nhiều quà. Chừa lề dưới đều, cho cuộn khi quá chiều cao màn hình.',
    [at('popup','Cuối hàng quà và đáy khung',[5,55,90,34])]]
];
export function inventoryNotes(items){
  const ids=new Set(items.filter(x=>x.source==='game').map(x=>x.id));
  return drafts.filter(d=>d[7].every(a=>ids.has(a.id))).map(([code,priority,area,title,observation,action,check,anchors])=>({
    rule:'inventory-'+code,tag:priority+' · Chờ duyệt',area:'Túi đồ · '+code+' · '+area,title,observation,action,check,anchors
  }));
}
