// Bind observations to the reviewed file bytes, not a name that may be reused by a revision.
// Optional bounds describe the affected area as percentages of the full screenshot.
export const findings = [
  {
    tag:'Cần chỉnh',
    title:'Tóc và mũ lấn tên, EXP che nhân vật',
    area:'Shop Danh Vọng · Ngoại trang · màn 27',
    observation:'Ở Lãng Khách, tóc che tên và +20% EXP đè lên tóc. Hàng cuối, mũ tím che gần hết tên. Nhãn 3 ngày đè lên phần dưới của nhiều nhân vật.',
    action:'Tách tên, hình, chỉ số và thời hạn thành các vùng riêng. Thử với mũ cao nhất và dáng rộng nhất, giữ giá thẳng hàng.',
    evidence:[['d074505c8dc9','Ngoại trang',[34,30,63,54]],['101f5f95c58b','Lãng Khách',[4,8,92,64]],['e868bb4557d8','Kiếm Khách',[5,16,90,57]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Tiêu đề lẫn vào hình trên thẻ minigame',
    area:'Minigame · màn 39',
    observation:'Hai thẻ Máy Gắp Thú có chữ đè lên nhân vật. Khối chữ hồng, cam và xanh lá gần độ sáng của nền ngay sau chữ, nhất là dòng dưới.',
    action:'Dành dải dưới cho tên. Giảm chi tiết sau chữ và làm đậm viền cùng tông. Thu nhỏ, kiểm tra cả tên lẫn biểu cảm.',
    evidence:[['8969c037fc4a','Cụm thẻ',[5,24,90,37]],['1100dc6a6b34','Kim cương',[4,50,92,43]],['e594d55937ca','Vàng',[5,51,90,42]],['b160959897ae','Quả Cầu',[8,49,84,45]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Gói 30K trông nhiều vàng hơn gói 145K',
    area:'Nạp vàng · màn 13–14',
    observation:'Ở màn 13, chồng xu 30K cao và dày hơn cụm 145K. Ở màn 14, 440K vẫn dùng cụm nhỏ. Nếu che số, hình gợi thứ tự giá trị ngược.',
    action:'Tăng dần số tầng và diện tích cụm vàng theo giá trị trong cùng nhóm. Giữ huy hiệu khuyến mãi riêng. Che số để kiểm lại thứ tự.',
    evidence:[['4f467e115e0f','145K · 1.9M · 30K',[2,24,96,16]],['bdb9711e37a3','440K · 1.9M · 30K',[2,37,96,16]]]
  },
  {

    tag:'Cần chỉnh', title:'Nút nền lộ sau popup', area:'Tượng Thần Biển · màn 07–10',
    observation:'Vẫn đọc được “CẦU NGUYỆN” ngay trên nút xanh. Ở màn 10, các hàng thuộc tính còn hiện xuyên qua ô thông báo.',
    action:'Làm tối UI phía sau, giữ nguyên độ sáng tượng và nút của popup. Kiểm tra trên máy xem có nhận ra ngay nút cần chạm.',
    evidence:[['484e11fe92db','07 · Tượng ngọc',[25,82,50,13]],['01cd3c8b0c27','08 · Tượng vàng',[25,82,50,13]],['54ae82ab0e4c','09 · Có quà',[25,82,50,13]],['3eb8b7628002','10 · Đã nhận',[25,82,50,13]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Ba chân dung lệch phong cách cartoon',
    area:'Thành tựu · màn 34',
    observation:'Rồng có nhiều gai nhỏ, Phượng Hoàng chìm trong vệt lửa. Quầng xanh của Tam Vỹ Hồ lấn đường bao đuôi. Cả ba khó đọc hơn Cua Jackpot cùng cỡ.',
    action:'Gom bờm, cánh và đuôi thành khối lớn. Giữ nét mặt, giảm hiệu ứng sát viền. So cả ba ở cỡ hàng Thành tựu.',
    evidence:[['9516875d77f6','Ba hàng đầu',[11,38,35,26]],['06a953a2ed2d','Rồng',[0,8,19,68]],['4f544671d71f','Phượng Hoàng',[0,8,19,68]],['c3efb2cb2e75','Tam Vỹ Hồ',[0,8,19,68]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Bông tuyết và lửa mất ranh giới ở cỡ nhỏ',
    area:'Icon · Đóng Băng và Rã Đông',
    observation:'Ở ô mô phỏng 40 px, đầu cánh tuyết trắng hòa vào ánh xanh nhạt. Rìa lửa và các vệt cam xung quanh nhập thành một mảng chéo.',
    action:'Giảm lóe quanh cánh tuyết. Gom lửa thành vài mảng lớn, hạ sáng nền sát mép. Kiểm lại khi che tên ở 40 px.',
    evidence:[['bbe3612a8471','Đóng Băng'],['f4c39777fd95','Rã Đông']]
  },
  {

    tag:'Cần chỉnh',
    title:'Mặt xu và cạnh chồng vàng nhập nhau',
    area:'Icon · phần thưởng vàng',
    observation:'Ở 40 px, hình từng chồng còn thấy nhưng các lớp xu dính nhau. Ở bản x1,000, nhãn che gần hết hàng xu phía trước.',
    action:'Giữ dáng chồng, chừa khe giữa các cụm và dùng bóng cam ở mép tiếp xúc. Đặt nhãn thấp hơn để lộ một mặt xu có cỏ bốn lá.',
    evidence:[['23526097beec','Cụm vàng'],['2332e2417960','Bản x1,000']]
  },
  {

    tag:'Cần chỉnh', title:'Mảng trắng lấn gân vỏ sò', area:'Icon · tiền tệ',
    observation:'Dáng quạt vẫn rõ nhưng phần trên gần trắng. Khi mô phỏng 40 px, các gân ở nửa trên nhập thành một mảng sáng.',
    action:'Giữ dáng và chất ngọc trai. Thu nhỏ vệt sáng, đưa tím xanh vào rãnh gân. Kiểm tra file gốc trên nền sáng và tối trước khi vẽ lại.',
    evidence:[['6fa446fe9e25','Vỏ sò']]
  },
  {

    tag:'Cần chỉnh',
    title:'Khung thưởng đen hút mắt khỏi đèn',
    area:'Đèn Thần · màn 31',
    observation:'Dải gần đen chạy ngang dưới đèn tạo mảng tối đặc, tách hẳn khỏi màu tím và vàng của sự kiện.',
    action:'Thử nền tím đậm cùng tông rèm, sáng hơn hiện tại. Giữ số lượng dễ đọc và kiểm tra lại điểm nhìn đầu tiên.',
    evidence:[['cfd43f998d0f','Khung quà',[6,62,88,11]],['5e034e6075bd','Chi tiết khung']]
  },
  {

    tag:'Cần chỉnh',
    title:'Nhãn thời hạn che cánh sao biển',
    area:'Shop Danh Vọng · Hồ cá · màn 25',
    observation:'Nhãn “10 ngày” nằm lên cánh dưới của cả ba sao biển. Các thẻ sáng gần trắng lặp lại làm vùng nền nổi mạnh.',
    action:'Tách thời hạn khỏi vùng hình, giảm độ chói nền. Giữ tên và giá trên cùng trục giữa các thẻ.',
    evidence:[['caad17a7848b','Dòng sao biển',[3,54,94,23]],['807cbe2f5a1e','Mỏ Tròn',[10,32,83,49]],['3eda626e42ec','Độc Nhãn',[10,32,83,49]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Giải 21M chưa nổi bật giữa bàn',
    area:'Hồ bơi · màn 32',
    observation:'21M, 311K và 155K đều dùng một đồng xu gần bằng nhau. Vòng sáng mạnh nhất nằm ở 100%, nên khó tìm giải vàng lớn nhất.',
    action:'Giữ nguyên vị trí gameplay. Dùng cụm vàng có khối nổi và điểm sáng riêng cho giải lớn. Kiểm tra khi thu nhỏ toàn bàn.',
    evidence:[['f5ea4a9987d0','Các giải giữa bàn',[13,37,71,24]],['a836a7ee59c1','Bàn chơi']]
  },
  {

    tag:'Cần chỉnh',
    title:'Các nút xác nhận thiếu độ nổi',
    area:'Tượng Thần Biển · màn 05, 07, 09, 10',
    observation:'Cầu Nguyện có cạnh dưới và mặt nút rõ. Tuyệt Vời, Nhận Quà và Đã Hiểu là mảng xanh phẳng, dễ lẫn với thông báo trạng thái.',
    action:'Thử chung một cấu trúc mặt sáng và cạnh dưới sẫm cho ba nút xác nhận. Giữ màu và mức nhấn theo vai trò.',
    evidence:[['62bcd1e6732d','Cầu Nguyện',[28,81,44,11]],['484e11fe92db','Tuyệt Vời',[31,85,38,9]],['54ae82ab0e4c','Nhận Quà',[31,85,38,9]],['3eb8b7628002','Đã Hiểu',[31,85,38,9]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Đồng hồ cát lệch phong cách bộ tượng',
    area:'Icon · quà Đèn Thần',
    observation:'Đồng hồ có khung cam, kính xanh và nền xanh lá. Khi đặt cạnh năm tượng, chất liệu và khung khiến nó trông thuộc nhóm khác.',
    action:'Dùng khung vàng và nền xanh đậm theo bộ tượng. Giữ eo đồng hồ và dấu cộng đủ tách khi thu nhỏ.',
    evidence:[['fea4aaab8d45','Đồng hồ cát'],['cfd43f998d0f','Hàng quà',[8,65,84,7]]]
  },
  {

    tag:'Cần chỉnh',
    title:'Mái hiên gợi quầy hàng bình dân',
    area:'Shop Danh Vọng · màn 25–27',
    observation:'Mái sọc cam trắng giống cách trang trí quầy Chợ Làng. Phần đầu shop ít gợi danh vọng và tính chất sưu tầm ngoại trang.',
    action:'Thử thay mái hiên bằng huy hiệu hoặc khung vinh danh, giữ nét bo tròn và màu biển. Xem lại cùng hàng nhân vật đầu.',
    evidence:[['d074505c8dc9','Shop Danh Vọng',[0,5,100,24]],['ef129ff79603','Chợ Làng',[0,5,100,15]]]
  },
  {

    tag:'Cần đối chiếu',
    title:'Dải thông báo ngang che nội dung',
    area:'Hồ cá và Shop Danh Vọng · màn 23–24',
    observation:'Dải viền vàng cắt ngang rùa ở màn 23, che số dư và một phần tiêu đề ở màn 24. Màn 25 cho thấy cùng shop khi không có dải.',
    action:'Kiểm tra lúc thông báo chạy và biến mất. Nếu lặp thường xuyên, đổi vị trí hoặc thu chiều cao để tránh che vùng cần đọc.',
    evidence:[['2aeb9ae6b193','Rùa',[0,12,100,12]],['efe44e22d94c','Có thông báo',[0,11,100,14]],['caad17a7848b','Cùng shop',[0,11,100,14]]]
  },
  {

    tag:'Cần đối chiếu',
    title:'Trạng thái “Đang thử” che thân Dino',
    area:'Gun Skin · Túi đồ · màn 17',
    observation:'Dino vẫn rõ đầu và sừng, nhưng dải “Đang thử” che thân. Cả tám thẻ bị làm tối trong ảnh, khó so màu gốc và chi tiết nhỏ.',
    action:'Thử đưa nhãn xuống chân thẻ. So trạng thái thường và đang thử ở cùng cỡ trước khi yêu cầu sửa nhân vật.',
    evidence:[['ef424c2b6bc0','Hai hàng đầu',[4,53,92,30]],['9e953da51b03','Khủng Long Dino',[4,36,92,46]]]
  },
  {

    tag:'Cần đối chiếu',
    title:'Chỉ số sát phần đầu Gun Skin',
    area:'Gun Skin · Túi đồ · màn 17',
    observation:'Tóc Quyền Vương, tai Miêu Nữ và hai búi tóc Thiện Xạ sát dòng chỉ số. Khoảng trống phía trên Rô bốt lại rộng hơn.',
    action:'Canh theo đỉnh tóc, tai và phụ kiện thay vì khung ảnh. Thử cùng vùng an toàn dưới dòng chỉ số, giữ nguyên tỷ lệ nhân vật.',
    evidence:[['6339396419be','Quyền Vương',[5,16,90,39]],['fbcf5f9c42e6','Miêu Nữ',[5,16,90,39]],['3612d3584315','Thiện Xạ',[5,16,90,39]],['e0bb4e6024ad','Rô bốt',[5,16,90,39]]]
  },
  {

    tag:'Cần đối chiếu',
    title:'Mặt tượng vàng chìm giữa các điểm sáng',
    area:'Nhân vật trang trí · Tượng Thần Biển',
    observation:'Tượng ngọc có mảng tóc xanh bao quanh mặt. Ở tượng vàng, mặt nhỏ và gần độ sáng của tóc, vương miện, đá và tay áo. Khi thu nhỏ, trang sức nổi trước biểu cảm.',
    action:'Giữ chất vàng và dáng thanh thoát. Thử hạ sáng tóc sau má và bớt điểm lóe sát mặt. So lại hai tượng cùng chiều cao.',
    evidence:[['228fee84fa3a','Tượng ngọc'],['998a12f91487','Tượng vàng']]
  },
  {

    tag:'Cần đối chiếu',
    title:'Nút đóng có ba cách dựng khối',
    area:'UI · Cống hiến, Tượng và Hồ sơ',
    observation:'Cùng dấu X nhưng khác màu chữ, độ lõm mặt nút và bề dày cạnh. Nút hồng cho cảm giác mềm hơn hai bản đỏ.',
    action:'Xác minh nhóm popup cần dùng chung nút. Thống nhất hình dấu X và hướng sáng trong từng nhóm, giữ màu riêng nếu có chủ đích.',
    evidence:[['114117a536c4','Đỏ · X trắng'],['a31791b092b5','Đỏ · X kem'],['2d77e1fcf568','Hồng · X trắng']]
  },
  {

    tag:'Cần đối chiếu',
    title:'Ngọc thưởng gần như mất hình',
    area:'Nạp vàng và Quà nạp lần đầu · màn 14, 28',
    observation:'Viên ngọc tím phía trên “7 ngày” nhỏ hơn rõ so với xu và kim cương bên cạnh. Ở cỡ toàn màn, mặt cắt chỉ còn một đốm tím.',
    action:'Kiểm tra lề trong suốt và tỷ lệ hiển thị của ngọc. Tăng kích thước phần hình, giữ khoảng hở với số ngày.',
    evidence:[['bdb9711e37a3','Hàng quà tặng',[4,25,93,10]],['0fcb03f355e0','Hàng quà nạp',[14,60,72,11]],['f7ce4c55bff7','Ngọc tím']]
  },
  {

    tag:'Cần đối chiếu', title:'Ba kiểu nút “Nạp Ngay”', area:'Ưu đãi và hội viên · màn 28, 30, 37',
    observation:'Cùng lời gọi nạp nhưng lần lượt là nút xanh bóng chữ trắng, cam chữ nâu và xanh vát góc chữ đậm.',
    action:'Xác minh đích đến và vai trò. Nếu cùng hành động chính, dùng chung dáng nút và kiểu chữ. Có thể giữ màu theo sự kiện.',
    evidence:[['0fcb03f355e0','28 · Nạp lần đầu',[30,69,40,10]],['d45601178762','30 · Nạp tích lũy',[30,65,40,11]],['ca38ce3da66f','37 · Hội viên',[26,78,48,11]]]
  },
  {

    tag:'Cần đối chiếu', title:'Nền của bộ tượng vàng', area:'Icon · 5 tượng vật phẩm',
    observation:'Cả năm ảnh cùng dùng khung vàng bo tròn, nền xanh ngọc pha tím và sao trắng. Mẫu team đã duyệt cho bộ này dùng nền xanh dương đậm, tia nhẹ và bỏ sao.',
    action:'Giữ khung và chất vàng. Kiểm tra phiên bản đang dùng trước khi thay nền theo mẫu. So lại đuôi tiên cá và váy nàng tiên khi thu nhỏ.',
    evidence:[['c8edcb3d956b','Tiên cá'],['fbda32b9f684','Sư tử'],['7e343255da18','Mèo'],['e106b26d943c','Thần mã'],['02bbe219a7ce','Nàng tiên']]
  },
  {

    tag:'Cần đối chiếu', title:'Chữ chồng lên thưởng VIP trên bản thử', area:'Giữ Lửa · cuối màn 01',
    observation:'Dòng “Tuyệt Vời” đè lên dòng thưởng màu trắng ngay trên nút “Nhận quà”.',
    action:'Kiểm tra bản live vì tệp có nhãn fake. Tách thông báo thành trạng thái riêng để đọc được cả hai dòng thưởng.',
    evidence:[['d5e71a4293a4','Giữ Lửa · bản fake',[27,84,47,7]]]
  },
  {

    tag:'Cần đối chiếu', title:'Cách viết “Nhận quà”', area:'Chữ trên nút · màn 01 và 09',
    observation:'Nút ở Giữ Lửa viết “Nhận quà”, còn popup cập nhật viết “Nhận Quà”. Hai nút cùng dáng và màu.',
    action:'Chọn một quy tắc viết hoa cho nút cùng vai trò. Màn 01 có tên file fake, cần xác nhận bản hiện hành trước khi giao sửa.',
    evidence:[['d5e71a4293a4','01 · Giữ Lửa',[31,91,38,8]],['54ae82ab0e4c','09 · Cập nhật',[30,86,40,9]]]
  },
  {

    tag:'Nên giữ',
    title:'Cá nóc đổi vai vẫn dễ nhận ra',
    area:'Nhân vật trang trí · màn 39',
    observation:'Nóc Index và Lật Cá cùng giữ má tròn, mắt lớn và thân xanh. Mái tóc, chiếc mũ và nét mắt tạo hai cá tính dễ phân biệt.',
    action:'Giữ đường bao đầu và tỷ lệ mắt khi đổi trang phục. Đánh giá phần chữ che hình riêng ở lượt UI.',
    evidence:[['a02050305477','Nóc Index',[1,0,46,100]],['3f2213484887','Lật Cá',[0,2,70,92]]]
  },
  {

    tag:'Nên giữ',
    title:'Biểu cảm rõ dù dáng khác nhau',
    area:'Nhân vật trang trí · đốm lửa, rồng, đầu bếp',
    observation:'Mắt và chân mày giữ điểm nhìn trên đốm lửa và rồng con. Đầu bếp nhận ra nhờ khăn, áo và nồi. Khối bo mềm giúp cả ba dễ đọc.',
    action:'Giữ dấu hiệu riêng khi tạo biến thể. Không ép nhân vật người và linh vật dùng cùng tỷ lệ đầu.',
    evidence:[['ab3d61b65ab2','Đốm lửa'],['e53fe45a5096','Rồng con'],['f7e88b323a5b','Đầu bếp']]
  }
];
