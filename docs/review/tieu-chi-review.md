# Tiêu chí review art — tổng hợp từ 2 skill của team

Nguồn: `review-character` (SKILL.md, rubric, review-theo-lo, phong-cach-nhan-vat, brief-game-ban-ca, mai-ngoc, ghi chú 13/12) và `review-game-icon` (SKILL.md). Đã xem ảnh tham chiếu liệt kê ở cuối.
Cột **Cách kiểm**: 🤖 = đo được bằng code · 👁 = cần mắt người/AI vision · 🤝 = máy gợi ý, người xác nhận.

## 0. Nguyên tắc chung cả hai skill

1. Ưu tiên theo thứ tự: **nhận diện / góc máy / chức năng chi → thứ tự cấp → lỗi hoàn thiện nhỏ**.
2. Mỗi góp ý phải có đủ: **vị trí trên hình · chi tiết quan sát được · tác động ở góc chơi · cách sửa cụ thể · cách kiểm lại**.
3. Phân mức: **Chặn vòng / Ưu tiên / Tinh chỉnh**. Chỉ ghi "Đã duyệt" khi team xác nhận (tool: nút Duyệt do người bấm, không để máy tự duyệt).
4. Không kết luận khi thiếu dữ liệu: ghi **"Chưa kiểm tra"** (ví dụ chỉ có PNG tĩnh thì chưa kết luận được FX, chuyển động, in-game).
5. Brief mới/mẫu đã duyệt/yêu cầu kỹ thuật của team **cao hơn** mọi quan sát từ art cũ. Một đặc điểm lặp lại ở art cũ vẫn có thể là lỗi chung.
6. Phân biệt bản đã chốt / bản thử / mẫu tham khảo (tool đã tách `_Tham_khao`).
7. Chấm điểm số chỉ khi team yêu cầu.

## 1. CHARACTER

### 1.1 Ba câu hỏi bắt buộc cho mỗi lần review
Người chơi **nhận ra ai**? Hiểu **skill phát ra bằng cách nào**? Thấy **giá trị gì ở lần lên cấp**?

### 1.2 Checklist

| # | Tiêu chí | Cách xem / ngưỡng | Cách kiểm |
|---|---|---|---|
| C1 | **Nhận diện & cá tính** | Che tên, xem ở cỡ chơi, viết 1 câu ấn tượng đầu + chi tiết khiến nhận ra loài/vai trò/sức mạnh; so brief. Dấu hiệu cốt lõi không đọc được ⇒ "chưa đạt nhận diện" | 👁 |
| C2 | **Nguyên bản** | So tổ hợp: đường bao đầu, mặt, dấu hiệu phục trang, vũ khí, động tác với nhân vật thị trường. 4 mức: *Chưa đối chiếu được / Chưa thấy dấu hiệu nổi bật / Cần chỉnh concept / Ưu tiên xác minh quyền sử dụng*. Phải ghi đối tượng + nguồn đã so. **Không dùng % khác biệt làm ngưỡng an toàn.** | 👁 (cần nguồn đối chiếu ngoài) |
| C3 | **Góc nhìn topview** | Mẫu chuẩn: đầu gần camera nhất, to nhất, vẫn thấy mặt; thân/eo/chân lùi dần, chân gần như khuất, chỉ ló mũi chân (~20% bàn chân lộ từ mũi cho dáng người cơ sở). Kết luận: **Khớp / Cần chỉnh / Chưa đủ góc**. Thân lộ dài như nhìn ngang trong khi đầu nhìn từ cao ⇒ kiểm phối cảnh thân trước | 👁 |
| C4 | **Động tác** | Ghi ý đồ + dấu hiệu nhìn thấy. Tách "góc máy" khỏi "hành động" khi góp ý. Tay chồng thân có thể đúng (Bọ Hung đẩy cầu) | 👁 |
| C5 | **Silhouette** | Bóng 1 màu ở cỡ nhỏ/xoay: đường bao còn gợi nhân vật + hướng ra đòn? So 4 pose mẫu | 🤝 (có thể tạo bóng tự động, người đánh giá) |
| C6 | **Tay/chân/vũ khí/bộ phận phát skill** | Khớp, chiều dài nhìn thấy, hướng ngón, điểm tì lên cán; hướng gối/cổ chân/mũi chân theo hành động; cung/kiếm/bài/súng: hình đặc trưng + vùng tiếp giáp. Thú: lần trục đầu–vai–lưng–hông; chân sau khuất theo hông, **tránh bàn chân sau nhô sát tai/sừng (dễ đọc thành chi tiết trên đầu)** | 👁 |
| C7 | **Số họ màu** | Ưu tiên **≤4, tối đa 5**; **75% màu chính / 25% phụ**. Đếm họ màu trên art đã render, gộp chuyển sáng tối trong cùng màu; ghi rõ nếu ước lượng bằng mắt | 🤖 đã có (họ màu); 🤖 chưa có (tỉ lệ 75/25) |
| C8 | **Khối & ánh sáng** | Màu tươi; vùng bắt sáng còn thấy màu/mặt khối, không cháy; vùng bóng đủ đậm để tách lớp, giữ sắc màu trong bóng, tránh mảng gần đen lớn | 🤖 một phần (tỉ lệ pixel cháy / gần đen), 👁 |
| C9 | **Render & viền nhẹ** | Cạnh sáng-tối gọn, chỗ tiếp giáp sạch; viền nhẹ tách tóc/da, ngón/vũ khí, giáp/vải; nêu đoạn viền cần tăng/giảm | 👁 |
| C10 | **Mật độ chi tiết** | Ở cỡ chơi tìm họa tiết/đinh tán/lọn tóc thành chấm hoặc vệt rối ⇒ đề xuất gom/bỏ, chỉ rõ nét giữ; thu nhỏ kiểm lại | 🤝 (thu nhỏ + đo nhiễu), 👁 |
| C11 | **Tạo hình riêng** | Dồn sáng tạo vào vùng thấy ở topview (đầu, tóc, phụ kiện, vũ khí/bộ phận phát skill); cách điệu mạnh điểm nhận diện; **tiết chế độ nhọn để giữ dễ thương, thân thiện**; giản lược thân dưới | 👁 |
| C12 | **Kỹ thuật PNG** | RGBA có vùng trong suốt, mép alpha sạch, khoảng cắt ở phần quan trọng, kích thước/lề/điểm neo theo thông số team. Xem trên nền sáng, tối, nền game | 🤖 đã có (nền trong suốt, mép, alpha rác, halo) |

### 1.3 Ba cấp Lv1 → Lv2 → Lv3
- So **riêng** Lv1→Lv2 và Lv2→Lv3, cùng cỡ, cùng góc, cùng pha.
- Phân cấp bằng **shape / trang phục / đạo cụ**, nâng bằng **chất liệu**; **chỉ đổi màu ⇒ bước đó chưa đạt**.
- Giữ dấu hiệu định danh xuyên suốt; kiểm lại loài, cá tính, độ dễ thương sau mỗi bước.
- Lv3 nên có **một khối đắt giá có hình riêng** (vd khóa áo vàng), phần còn lại gom thành mảng yên.
- Nhân vật che mặt: biểu cảm qua mặt nạ/visor/tư thế đầu.
- Đã thấy trong mẫu Mai Ngọc: v2 (trượng + áo choàng quá lớn, sừng bè ngang gợi **sừng trâu**) → v5 (sừng xoắn cao phân cấp rõ nhưng **mất dễ thương**) → v6 (nụ sừng / sừng cong thanh / sừng ngọc cuộn mềm; mắt tròn má đầy giữ kháu khỉnh; áo choàng gọn) là bản nền team chọn. Bài học: *"thấy được cấp cao nhưng đọc sai loài vẫn phải sửa dáng ngoài"*.
- Cách kiểm: 👁 gần như hoàn toàn. 🤝 tool có thể ghép Lv1/2/3 cạnh nhau cùng cỡ và hiện silhouette.

### 1.4 Khả năng đọc trong game
- **Skin cánh** là ngoại trang mua riêng: chừa khoảng thoáng quanh đầu, vai, vùng phát skill; so **tháo/lắp cánh** cùng pose (Lv3 đặc biệt).
- Xem trong **ô shop** (ẩn tên thử nhận diện, nhãn có che mặt/sừng/cánh?), **preview shop** (crop/góc xoay/điểm neo/thứ tự lớp), **màn bắn cá** (nền nước xanh, HUD, đạn, lưới, FX che).
- Feedback ghi theo cột **PNG / Ô shop / Preview shop / In-game**; lỗi chỉ xuất hiện sau khi ghép thì kiểm kích thước/crop/độ sáng FX trước khi đề xuất vẽ lại.
- Hình tĩnh chỉ kết luận pha nhìn thấy; nêu kích thước đã thử.

### 1.5 Review theo lô
- Danh sách theo **nhân vật → biến thể → phiên bản → góc/trạng thái**; dùng tên file hoặc hàng/cột.
- Đặt cặp dễ nhầm cạnh nhau; so tỷ lệ cách điệu, khối, bảng màu, chất liệu, mật độ chi tiết trong cùng nhóm/vai trò.
- Báo cáo: phạm vi đã kiểm → vấn đề chung → bảng `Nhân vật/biến thể | File/phiên bản | Kết quả | Ưu tiên | Việc cần làm & cách kiểm lại`.
- Bản sửa: ghép đúng phiên bản; kiểm lại feedback kỳ trước (đã đạt / còn mở / hồi quy / chưa kiểm được).

## 2. ICON

### 2.1 Câu hỏi theo nhóm (khi thu nhỏ, người chơi cần nhận ra gì?)
Vật phẩm (chi tiết phân biệt với món gần giống) · Trang bị & ngọc (loại/cấp/trạng thái qua dáng, mặt cắt, khung) · Kỹ năng & bổ trợ (dấu hiệu hiệu ứng, bị số lượng/hồi chiêu che?) · Huy hiệu & danh hiệu (thành tích/cấp bậc khi bỏ chữ nhỏ) · UI chức năng (gợi thao tác gì khi che nhãn, nhầm nút lân cận?).

### 2.2 Checklist

| # | Tiêu chí | Cách xem / ngưỡng | Cách kiểm |
|---|---|---|---|
| I1 | **Đọc hình** | Che nhãn, mô tả vật thể nhận ra + điều gợi về công dụng/phần thưởng; phân biệt "nhận ra vật" với "hiểu đúng giá trị" | 👁 |
| I2 | **Giữ chi tiết mang thông tin** | Thử bỏ từng chi tiết trang trí; nếu rõ hơn ⇒ đề xuất lược bỏ. Chi tiết quyết định ý nghĩa nhỏ ⇒ phóng lớn/tạo khoảng hở. Đồng xu vs chồng xu phải khác dáng | 👁 |
| I3 | **Kiểm từ nhỏ đến lớn** | Bắt đầu ô nhỏ nhất (mô phỏng **40px** nếu chưa rõ), từng cỡ dùng thật, cạnh icon dễ nhầm. Ghi cỡ đã xem, phần còn nhận ra, chi tiết bắt đầu khó đọc. Chỉ nhận ra khi phóng to ⇒ sửa dấu hiệu bị mất trước khi chỉnh chất liệu | 🤝 (tool đã có dải 32/48/64/96) |
| I4 | **Nền tối** | Chủ thể nổi trên nền tối ô UI; phần tối nhất không chìm; chỉnh sáng ở cạnh tiếp giáp. PNG trong suốt thử trên nền tối của ô UI, giữ vùng trong suốt | 🤖 đã có (viền tối dễ chìm) |
| I5 | **Khung bao chung (đường gióng)** | Chọn 1 ô ngoài, tâm và 4 đường giới hạn chung cho cùng cấp hiển thị; so **chiều rộng/cao/khoảng đệm của hình chính**. Đo phần hình nhìn thấy (gồm viền), **bỏ lề trong suốt, bóng mờ, hạt sáng**. Giữ tỷ lệ, cạnh chi phối chạm giới hạn; hình dài/hẹp chừa khoảng trống chiều kia. **Không kéo dãn/cắt/thêm chi tiết lấp đầy ô** | 🤖 chưa làm tốt (hiện chỉ cờ "lệch kích thước") |
| I6 | **Độ lớn cảm nhận** | Bật đường gióng kiểm lề/tâm, tắt để so độ lớn cảm nhận: vật mảnh quá nhỏ, vật đặc quá nặng ⇒ chỉnh tư thế/độ dày/tỷ lệ chi tiết | 🤝 (đo diện tích chiếm, người phán) |
| I7 | **Độ đồng bộ trong bộ** | Cùng nền, cùng cỡ ô; so các icon cùng vai trò; cặp dễ nhầm; mất dấu hiệu nào. Thiếu mẫu đối chiếu thì **chỉ review chính icon và giới hạn kết luận về đồng bộ**, **không trừ điểm vì thiếu mẫu** | 🤝 |
| I8 | **Mép/alpha** | Hình, phân bố sáng tối, vật liệu, chồng lấp, mép ảnh; nghi lỗi tách ảnh ⇒ kiểm file nguồn | 🤖 đã có |

### 2.3 Hai mẫu đã duyệt 12/12/2026 (đích mỹ thuật)
- **Tượng vàng**: chất vàng, **khung vàng bo góc**, nét sáng viền trắng quanh tượng, **nền xanh dương đậm có tia tỏa nhẹ**, **bỏ ngôi sao trắng trang trí trong khung**. So diện tích chủ thể trong khung và đường bao; tiên cá (đuôi cong, vây nhô phải) vs nàng tiên (tà váy xòe + 2 cuộn mây) phải còn phân biệt khi thu nhỏ. **Ô 3 (mèo + búa)**: phải nhận ra tai mèo, áo choàng, bàn chân nắm cán, khoảng cán nối tới đầu búa lục giác cao có dấu sét; nếu chỉ thấy lục giác sát tay dễ đọc thành huy hiệu ⇒ sửa khối và khoảng hở trước khi thêm chi tiết.
- **Tiền tệ** (nền trong suốt): đồng vàng (cỏ bốn lá, vòng nổi, cạnh dày, vàng sáng vs cạnh cam, lóe nhỏ ở vành) · kim cương (dáng rộng, chóp dưới, sắc hồng tím, mặt cắt gom thành mảng) · vỏ sò (dáng quạt, chất ngọc trai tím xanh, vệt trắng ở đỉnh gân; thử nền sáng + tối) · cụm vàng (cỏ trên mặt xu, bóng cam tách lớp, khe giữa hai chồng, đồng phía trước).
- Lưu ý chống nhầm: **tên file/thư mục/art cũ có thể gây nhầm** (đồng hồ cát thuộc bộ tượng vàng; sao có cánh trong `giay_phep` là trượng phép thuật, giữ cán; mũ đầu bếp icon nguyên liệu 04 đã chấp nhận). Khi nghi ngờ, **hỏi/ghi giả định**, đừng tự kết luận.
- Màu/khung/vật liệu/quy ước cấp bậc mới = **đề xuất để duyệt**, **không mặc định sao chép cách render tượng vàng/tiền tệ sang nhóm khác**.

## 3. Hạng mục chưa có skill (UI_UX, Background, Screen_game, Text)
Hiện **không có tiêu chí do team viết**. Tool chỉ áp các phép kiểm kỹ thuật chung. Cần team cung cấp (hoặc viết skill) cho: bảng màu/độ bão hòa UI, quy ước bo góc & viền, kích thước chuẩn panel/nút/popup, tiêu chí background (độ tương phản với sprite/HUD, tileable, vùng an toàn), và quy ước chữ trong UI (thư mục `Text` hiện chỉ là bản ghi chữ lấy từ ảnh).

## 4. Việc này ảnh hưởng thế nào tới tool

**Có thể đo bằng code (đã/nên làm):** nền trong suốt, mép alpha, halo, mảnh rời, số họ màu, tỉ lệ 75/25, pixel cháy/gần đen, viền tối chìm, khung bao nội dung so với nhóm (cho I5), cỡ hiển thị nhỏ, ghép Lv1/2/3 cạnh nhau, tạo silhouette.
**Bắt buộc cần mắt (AI vision hoặc người):** C1, C2, C3, C4, C6, C9, C11, toàn bộ phân cấp Lv, I1, I2, I6, I7.
**Cách đưa vào tool:** mỗi tiêu chí 👁 trở thành một "câu hỏi" kèm vùng khoanh + mức Chặn vòng/Ưu tiên/Tinh chỉnh + trường *Chưa kiểm tra*; kết quả AI đi vào `data/ai_notes.json` (đã được tool hiển thị).

## 5. Phạm vi đã đọc và chưa đọc (nói rõ để khỏi nhầm)

**Đã đọc đủ chữ:** SKILL.md (cả 2 skill), rubric, review-theo-lo, phong-cach-nhan-vat, brief-game-ban-ca, mai-ngoc, ghi chú 13/12.
**Đã xem ảnh:** top-view-nguoi-thu, cau-truc-nguoi-thu, thu-bon-chan, thu-bon-chan-lung-ro, 03-huong-xoay, 04-khoi-than, 06-tay-va-buoc-chan, doi-chieu-skin, mai-ngoc v2/v5/v6, guild_icon, tuong-vang, tien-te.
**Chưa xem:** 01-khoi-dau, 02-dang-chibi, 05-ngu-quan, 07/08/09 (chó, chibi, mèo), pose-chuan, 3 dáng người còn lại (bước, bay, đứng tấn), 2 ảnh thú đuôi rồng, silhouette-pose.html, dung-pose.html (công cụ tương tác), video_canh_nhan_vat.mp4, các ảnh `goc/` của skill icon, và các ảnh game thật mà brief nhắc tên (`char_shop_*`, `char_ingame_*`, `bo_hung.png`…, chúng không có trong thư mục).
**Chưa chắc / cần team xác nhận:** thông số kỹ thuật thật (kích thước ô icon, lề, điểm neo), nhân vật thị trường dùng để so nguyên bản, mẫu duyệt cho UI/Background.
