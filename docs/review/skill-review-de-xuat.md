# Kinh nghiệm review theo hạng mục · BẢN NHÁP để bạn duyệt

Dùng để làm skill đánh giá chuẩn cho từng hạng mục. Mỗi dòng có **mã số**, bạn chỉ cần ghi bên cạnh: `giữ`, `xóa`, hoặc sửa nội dung.

**Nhãn nguồn**
- **[Team]**: team đã xác nhận trong mục Kinh nghiệm review của Art Studio (tôi chỉ gom lại, rút gọn).
- **[Đề xuất]**: tôi rút ra từ art hiện có trong `Nguyen_lieu_game`. Chưa ai xác nhận, **mặc định coi là chưa dùng** cho tới khi bạn duyệt.
- **[Hỏi]**: cần bạn quyết trước khi thành quy tắc.

**Nguyên tắc viết:** mỗi ý một câu ngắn, nêu rõ phần tử và cách chỉnh, kèm ví dụ file. Chỗ nào thiếu căn cứ thì ghi "Chưa kiểm tra".

---

## A. Quy tắc chung (mọi hạng mục)

- **CH-01 [Team]** Ưu tiên hình rõ, sạch, dễ nhìn ở cỡ thật trên điện thoại. Cartoon là mặc định, 2D hoặc 3D tùy asset. Dáng rõ, bo tròn, khối đơn giản.
- **CH-02 [Team]** Khi dùng ảnh tham khảo, tách nguyên tắc chung khỏi cách vẽ riêng của mẫu. Chỉ lưu đặc điểm riêng theo phạm vi người dùng xác nhận.
- **CH-03 [Team]** Nhân vật, Icon, Art Effect: review như artwork độc lập. UI, Background, Font/Text: review trong ngữ cảnh. Thiếu ngữ cảnh thì ghi "cần kiểm chứng trong ngữ cảnh".
- **CH-04 [Team]** Phân biệt "nhận ra vật thể" với "độ rõ từng khối và chi tiết đặc trưng khi thu nhỏ".
- **CH-05 [Team]** Khi rà hàng loạt, không coi mẫu đã được góp ý là phát hiện mới. Mẫu tốt và mẫu cần tránh chỉ áp dụng đúng phạm vi đã ghi.
- **CH-06 [Team]** Chỉ người trong team ghi "Đã duyệt". AI chỉ đề xuất. Chọn phương án dùng cho game và duyệt mẫu chuẩn là hai việc riêng.
- **CH-07 [Đề xuất]** Bước kiểm kỹ thuật chạy trước mọi review: PNG alpha sạch, không viền tím/vàng, không mảnh thừa, không cắt phẳng ngoài ý muốn, tên snake_case, không trùng file.
- **CH-08 [Đề xuất]** Độ phân giải nguồn phải đủ cho cỡ hiển thị. Không phóng ảnh nhỏ lên ô lớn (gặp ở ngọc 63–89 px, nút x15 ~70 px, `tuong_than_bien` 164 px).
- **CH-09 [Đề xuất]** Ảnh chụp màn hình phải cắt viền đen thiết bị trước khi review hoặc đưa vào kho chuẩn.
- **CH-10 [Hỏi]** Có đặt ngưỡng tối thiểu về kích thước cho từng loại asset không (ví dụ icon ≥ bao nhiêu px)?

---

## B. Icon

- **IC-01 [Team]** Hình đơn giản, cách điệu, phóng lớn dáng đặc trưng để gần hay xa đều nhận ra vật thể và chủ đề.
- **IC-02 [Team]** Màu tươi, trong, dễ thương. Chuyển màu mềm nhưng vẫn phân sáng tối rõ để thấy khối.
- **IC-03 [Team]** Viền cùng tông, **đậm hơn 50%** màu vật thể (kim cương tím dùng viền tím đậm). **Tránh viền đen** trên hình icon. Chỉ chữ/số mệnh giá tiền dùng viền đen.
- **IC-04 [Team]** Sáng chính từ trên trái xuống dưới phải. Giữ ý tưởng gốc, chọn góc theo art gốc. Có nhóm cùng nghiêng, có nhóm giữ chính diện để đọc đúng hình.
- **IC-05 [Team]** Dùng chung Stroke, Inner Shadow, Drop Shadow theo `fx_ref_icon.psd`. Thông số là của mẫu, chưa chốt cứng cho mọi icon.
- **IC-06 [Team]** Concept lấy từ art gốc đúng mã trong game. Ảnh tham khảo chỉ để học render.
- **IC-07 [Team]** Vàng có chuyển sắc ánh kim. Kim cương có mặt phản quang. Vỏ sò có dáng và gân đặc trưng, màu chuyển mượt theo khối.
- **IC-08 [Team]** Cụm xu, kim cương: xếp chồng có lớp trước sau, nghiêng khác nhau theo điểm tựa, không dựng thẳng đứng hay xếp đều. Rương: tiết chế vân gỗ và phản chiếu kim loại, ưu tiên mảng màu lớn.
- **IC-09 [Team]** Icon buff: kiểm ý nghĩa hình chính và tương phản sáng tối giữa hình với nền ô. Buff 25%, 50%, 100% đặt trong khung đồng bộ với Lâu Hơn, Đạn Đôi. Ảnh trong khung cùng hướng và cùng nguồn sáng.
- **IC-10 [Team]** Giữ riêng nhân vật và Gun Skin, kể cả khi nằm trong nhóm Icon (Mèo Chiêu Tài, Buffalo, Elsa, Zoro).
- **IC-11 [Đề xuất]** Mỗi nhóm icon (buff, ngọc, rương, tượng, tiền tệ) dùng **một khung và một cách viền**. Hiện buff 25/50/100 là mảng tròn, `dan_doi` và `hong_tam` là khung vuông bo, `exp` không khung.
- **IC-12 [Đề xuất]** Các bản biến thể (x15, x2) xuất cùng cỡ với bản gốc. Bản x15 hiện chỉ ~70 px so với ~177 px.
- **IC-13 [Đề xuất]** Icon FX dạng đuôi, lửa vẫn theo ngôn ngữ cartoon: viền hoặc mảng màu rõ, không vẽ tay mờ. Ví dụ cần chỉnh: `hinh_duoi_rong_lua/xanh/tim_hong`, `duoi_mua_lan`.
- **IC-14 [Đề xuất]** Ngọc, đá: tránh vân tối bẩn và nhiễu. Mặt cắt lớn, sáng tối theo từng mặt.
- **IC-15 [Đề xuất]** Dấu hiệu "cũ" cần đối chiếu: nhiều chi tiết nhỏ, tông tối, quầng xanh quanh hình (gần ba ví dụ chim lửa, rồng vàng, thú trắng). Ví dụ cần xác nhận: `phao_nhiem_vu`, `sung_vang_xem_truoc`.
- **IC-16 [Đề xuất]** Icon nền sáng/trắng (bông tuyết `dong_bang`) cần tách khối khỏi nền ô khi thu nhỏ.
- **IC-17 [Đề xuất]** Luôn xem icon ở 40–64 px trên nền tối và nền sáng trước khi kết luận.
- **IC-18 [Hỏi]** Bộ icon buff dùng khung nào làm chuẩn: vàng-xanh (như bộ tượng) hay xanh bo (như `dan_doi`)?

---

## C. Nhân vật

- **NV-01 [Team]** Có hai dòng: (1) **trang trí**, cartoon 2D cách điệu mạnh, dễ thương, vui, màu tươi, có thể gợi cảm nhẹ; (2) **Gun Skin**, thay vị trí súng trong màn bắn cá. Xác định vai trò trước khi review.
- **NV-02 [Team]** Dòng trang trí: ưu tiên cách điệu dáng đặc trưng, khối rõ, chuyển sáng tối mềm. Khác biệt giữa các biến thể **tự nó chưa đủ** để kết luận lệch phong cách.
- **NV-03 [Team]** Dòng Gun Skin: dùng skill `review-character`. Xét nhận diện, cá tính ở góc nhìn từ trên cao, dáng và động tác, màu và hình khối. Khi đủ ba cấp, so riêng Lv1→Lv2 và Lv2→Lv3.
- **NV-04 [Team]** Đánh giá độ đồng bộ cả bộ riêng với chất lượng từng mẫu.
- **NV-05 [Team]** Ba ví dụ sinh vật cũ (chim lửa, rồng vàng, thú trắng có quầng xanh) dùng để đối chiếu khi xem bản sửa. Không loại trừ chủ đề hay loài.
- **NV-06 [Đề xuất]** Với nhân vật trang trí, bước đầu chỉ kiểm kỹ thuật: độ phân giải so với bản nguồn, alpha sạch, viền tím/vàng, mảng thừa, cắt phẳng. Ví dụ cần chỉnh: `tuong_than_bien`, `sinh_vat_ben_tren`, `ca_cam_alpha`, `dau_bep`.
- **NV-07 [Đề xuất]** Sinh vật nhỏ: có viền ngoài đậm tông tối và mảng màu rõ. Tránh vẽ tay mờ không viền (`ca_cam_alpha`).
- **NV-08 [Đề xuất]** Tượng nhiều cấp: ghi gợi ý "giữ khuôn mặt và vương miện qua các cấp, nâng bằng chất liệu và bệ" (theo `tuong_cam`). Chỉ coi là lỗi khi team chốt.
- **NV-09 [Hỏi]** `ngon_lua`, `rong_cam`, `dau_bep` là mascot UI hay có thể thành skin chơi được? Quyết định có áp dụng NV-03 hay không.
- **NV-10 [Hỏi]** Tượng Thần Biển có phải giữ nhận diện chibi qua Lv.1→Lv.4 không, hay đổi dáng là chủ ý?

---

## D. UI · Nút và điều hướng

- **UN-01 [Team]** Độ dày khối đủ rõ để nhận ra vùng bấm. Hình đơn giản, bo tròn mạnh, màu tươi.
- **UN-02 [Team]** Đánh giá riêng "nhận ra nút" và "đồng bộ giữa các nút". Không lấy render của một nút làm chuẩn chung (Art Lead đã nêu các nút chưa đồng bộ render).
- **UN-03 [Đề xuất]** Cùng chức năng thì cùng một kiểu. Hiện nút đóng có ≥4 kiểu, "Nạp Ngay" có 3 bản, nút xanh lá có gel (`nut_50`) và neon phẳng (`nut_nhan_qua_*`).
- **UN-04 [Đề xuất]** Mọi trạng thái của nút (thường, khóa, nhấn) cùng ngôn ngữ. Kiểm các nút xám/mờ (`nut_qua_1`, `nut_tien_manh_tui`) có đúng là trạng thái khóa không.
- **UN-05 [Đề xuất]** Chữ trên nút: tách rõ khỏi nền nút (xanh đậm trên xanh neon là ví dụ yếu). Viền đen cho chữ số mệnh giá là hợp lệ.
- **UN-06 [Đề xuất]** Mép nút sạch, không nhiễu hạt, không dải thừa (`nut_menu` có dải đen, `nut_x100` nhiễu).
- **UN-07 [Đề xuất]** Mũi tên và biểu tượng nhỏ (≈40 px) xuất ở độ phân giải cao để không răng cưa.

## E. UI · Banner và tiêu đề (gồm Font / Text)

- **BN-01 [Team]** Hình ảnh là điểm nhìn chính, chữ và thông tin phụ hỗ trợ. Kiểm cách đặt chữ, căn lề, khoảng cách giữa các nhóm để thấy thứ tự chính phụ.
- **BN-02 [Team]** Tránh để tiêu đề che nhiều nhân vật hoặc chi tiết nhận ra trò chơi.
- **BN-03 [Team]** Kiểm độ tách của cả viền và khối chữ với nền và hình ngay sau chữ. Khi chữ và nền cùng tông, cần chênh sáng tối đủ rõ để đọc cả cụm.
- **BN-04 [Team]** Tách vùng hình với tên, chỉ số, thời hạn để chữ và hình không che nhau.
- **BN-05 [Đề xuất]** Tiêu đề màn cùng cấp dùng một kiểu chữ, hoặc ghi rõ ngoại lệ theo tính năng. Hiện có ≥7 kiểu (bong bóng xanh, giấy cam, gỗ tối, lửa, vàng viền đen, dải đỏ mỏng, băng xanh).
- **BN-06 [Đề xuất]** Chữ không gần cùng tông nền: `banner_lang_chai` chữ nâu trên gỗ nâu.
- **BN-07 [Đề xuất]** Không để chữ lộ từ lớp dưới (`banner_dieu_kien` lộ "CẦU NGUYỆN"), không cắt chữ ở mép (`banner_thong_bao`).
- **BN-08 [Đề xuất]** Chữ phụ nhỏ kiểm ở cỡ hiển thị thật. Ví dụ: `banner_mo_khoa`, tab ngoại trang.

## F. UI · Thanh và Tab

- **TT-01 [Team]** Góc bo mềm theo đường cong mẫu. Khi hai khung lồng nhau, căn lề đều và giảm bo góc trong so với góc ngoài (ví dụ cặp 30 px và 15 px).
- **TT-02 [Team]** Căn mép theo đường gióng sẵn có. Chú thích hiện khi chạm giới hạn phần che hình vật phẩm.
- **TT-03 [Đề xuất]** Cùng cấp dùng một kiểu tab. Hiện có ba: dẹt, viên thuốc, mỏng góc cạnh.
- **TT-04 [Đề xuất]** Tab đang chọn nhận ra được không chỉ bằng màu (viền, đậm hơn, hoặc dấu hiệu khác).
- **TT-05 [Đề xuất]** Chữ tab đọc được ở cỡ thật. `thanh_tab_ngoai_trang` hiện gần như không đọc được.
- **TT-06 [Đề xuất]** Thanh tiến độ: khung, nền, phần tô và số theo cùng ngôn ngữ. Màu phẳng neon hoặc đỏ rượu (`thanh_tien_do_man_02`, `thanh_tien_te_man_31`) nhìn như bản chưa hoàn thiện, cần xác nhận.

## G. UI · Ô và thẻ

- **OT-01 [Team]** Xem toàn màn: phân bố màu, vị trí chữ, phạm vi dành cho hình trên từng thẻ.
- **OT-02 [Team]** Thẻ có số lượng: kiểm tương phản chữ số với nền ngay sau chữ ở cỡ thật (nền sáng gần chữ trắng "x3" là ví dụ yếu). Vị trí số (giữa dải đáy hay góc phải) **chưa chốt** cho cả bộ.
- **OT-03 [Team]** Khoảng trống quá lớn giữa tên và hình: đưa hình lên gần tên để chừa chỗ cho số lượng.
- **OT-04 [Team]** Nền gần trắng lặp trên nhiều thẻ gây chói. Giảm chói, giữ chủ thể nổi (áp dụng cho Shop Danh Vọng).
- **OT-05 [Đề xuất]** Hình vật phẩm đủ lớn so với thẻ. Ví dụ: thẻ `slot_ngoc_*` có hình chỉ khoảng 1/4 thẻ.
- **OT-06 [Đề xuất]** Trạng thái khóa hoặc mờ vẫn đọc được tên và chỉ số (`slot_duoi_*`, `slot_ngoc_*`, `slot_canh_*`).
- **OT-07 [Đề xuất]** Nút giá và nút hành động không bị lớp khác che. Nghi ngờ lỗi xuất ở `goi_1m`, `goi_450k_man_14`, `goi_60k_man_14`, `goi_200k` (cần mở file gốc xác nhận).
- **OT-08 [Đề xuất]** Không đưa ô giữ chỗ (`slot_trong`, ô xám) vào bản giao.
- **OT-09 [Hỏi]** Bốn họ thẻ (kem, xanh nhạt, nâu vàng ca-rô, vé nạp) là chủ ý theo chức năng phải không? Nếu có, ghi tên và vai trò từng họ.

## H. UI · Popup và Panel

- **PP-01 [Team]** Khi popup xuất hiện, kiểm lớp phủ ở nút và chữ màn bên dưới. Giảm độ nổi của UI nền để vật vừa mở, thông tin và nút popup giữ sự chú ý. Xác nhận trong game về chạm xuyên.
- **PP-02 [Team]** Tránh mảng đen hoặc gần đen diện rộng làm nền khung nội dung. Giữ tương phản đủ để đọc chữ và nhận ra phần thưởng.
- **PP-03 [Team]** Phần thưởng lớn cần là điểm nhấn chính (xem toàn bàn, kiểm cách sắp xếp và mức nổi bật).
- **PP-04 [Team]** Trang trí đầu shop phải đúng tinh thần chủ đề (mái hiên sọc cam trắng lệch với "danh vọng").
- **PP-05 [Đề xuất]** Popup cùng cấp dùng chung khung, nút đóng, vị trí tiêu đề. "Da" UI khác nhau theo tính năng (xanh, gỗ nâu, tím) phải là chủ ý.
- **PP-06 [Đề xuất]** Vùng nội dung trống không để tối đặc (`popup_cap_nhat_man_10`, `panel_qua_moc_man_10`).
- **PP-07 [Hỏi]** Hội viên xanh, Làng Chài gỗ, Ưu đãi gỗ tối, Nạp tích lũy xanh ngọc: giữ riêng theo tính năng hay đồng bộ một "da"?

## I. Background

- **BG-01 [Team]** Review trong ngữ cảnh, xem toàn cảnh. Phân biệt với lớp phủ và nền của icon.
- **BG-02 [Team]** Phong cách cartoon 2D casual: cách điệu, có độ dày. Làm rõ khối bằng ánh sáng và bóng đổ. Mặt nước cần trong trẻo.
- **BG-03 [Đề xuất]** Phân biệt **nền đầy đủ** và **mảnh cắt** ("lộ ra", viền, cột). Mảnh cắt không kết luận bố cục. Chỉ kiểm kỹ thuật: độ phân giải, đường nối, dải đổi màu, mảng UI dính vào.
- **BG-04 [Đề xuất]** Nền không tranh chú ý với chủ thể và UI. Kiểm vùng ngay sau UI về độ sáng và tương phản.
- **BG-05 [Đề xuất]** Cùng một chương hoặc màn dùng cùng ngôn ngữ nền. Kiến trúc render tối kiểu ảnh AI (`kien_truc_hanh_lang_*`, `ho_ca_ria_phai`) lệch với nền cartoon sáng, cần xác nhận.
- **BG-06 [Đề xuất]** Màu đục, bùn ở vùng tái tạo (`tia_sang_lo_ra`, `tia_sang_vang`) cần kiểm so với phần gốc.
- **BG-07 [Hỏi]** Bộ nền chuẩn cho mỗi màn gồm những ảnh đầy đủ nào? Có thể bổ sung để review đúng cách không?

## J. Art Effect / FX

- **FX-01 [Team]** Quầng màu của FX nằm trong vùng trong suốt của PNG. Kiểm riêng ảnh 1:1, nền trong suốt và bản có FX.
- **FX-02 [Team]** Mẫu FX icon: stroke ngoài cùng tông đậm, inner shadow sáng, hắt màu, drop shadow tách riêng với viền (thông số mẫu chưa chốt cứng).
- **FX-03 [Đề xuất]** FX không che silhouette hay chi tiết chính. Kiểm ở 64 px.
- **FX-04 [Đề xuất]** Mép alpha sạch, không halo sáng/tối khi đặt lên nền UI tối.

## K. Vật thể / Item

- **VT-01 [Team]** Dùng chung hướng sáng trên trái. So hướng xoay theo nhóm vật phẩm (mảnh túi mù vàng cùng chiều với đồng hồ cát; điểm sáng trên chóp Bomb ở phía trên trái).
- **VT-02 [Team]** Đồng bộ màu theo nhóm vật liệu.
- **VT-03 [Team]** Dựng khối cân (chuông): hai sườn cân theo trục, miệng chuông elip liền mạch, giảm nghiêng nếu thân bị kéo lệch.
- **VT-04 [Team]** Vỏ sò: dáng quạt chính diện (A) cho trang trí, dáng hơi nghiêng thấy độ dày (B) cho vật phẩm thu thập. Cả hai bo tròn, viền cùng tông.
- **VT-05 [Đề xuất]** Cùng loại vật liệu dùng cùng cách tả (mọi đồ vàng cùng chuyển sắc ánh kim).

## L. Cách viết kết quả review

- **KQ-01 [Team]** Tóm gọn theo hạng mục và tiêu chí. Ý chính và cách chỉnh là gạch đầu dòng, mỗi ý một câu. Căn cứ để mở thêm khi cần.
- **KQ-02 [Team]** Đặt ảnh có đánh dấu và góp ý cùng một khung, dùng cùng số. Chọn từ ảnh hoặc từ góp ý đều làm nổi đúng vùng.
- **KQ-03 [Team]** Ưu tiên góp ý có tác động lớn.
- **KQ-04 [Đề xuất]** Màn kết quả mở đầu bằng kết luận (Đạt / Cần sửa / Chưa đủ căn cứ), tối đa 5 lỗi xếp theo mức, mỗi lỗi một dòng dạng "Lỗi → Cách sửa".
- **KQ-05 [Đề xuất]** Mức độ gồm: Chặn vòng, Ưu tiên, Tinh chỉnh. Ghi **độ tin cậy** cho mỗi phát hiện, mặc định ẩn gợi ý tin cậy thấp.

---

## Gợi ý cách duyệt

1. Với mỗi mã **[Đề xuất]**, ghi `giữ`, `xóa` hoặc sửa nội dung.
2. Với mã **[Hỏi]**, ghi câu trả lời ngắn.
3. Mục nào **[Team]** mà bạn thấy sai hoặc lỗi thời, ghi `sửa` để tôi cập nhật cả trong Art Studio.
4. Khi bạn duyệt xong, tôi sẽ: (a) lưu phần đã duyệt vào mục Kinh nghiệm review của Art Studio theo đúng loại và tiêu chí, (b) đóng gói thành skill cho từng hạng mục.
