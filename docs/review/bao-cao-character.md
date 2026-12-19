# Review Character · `E:\Nguyen_lieu_game\Character`

**Phạm vi:** 10 asset (Mau_AI 2, Nhan_vat 2, Sinh_vat 3, Tuong 3) + 9 ảnh tham khảo (`_Tham_khao`, không chấm). Xem từng file ở cỡ gốc/thu nhỏ trên nền xám và nền sáng, đối chiếu với ảnh màn hình `Screen_game` 3, 6, 7, 8 và mẫu của skill `review-character`. Lỗi đã ghi vào tool, hạng mục **Character**.

**Điều cần nói trước:** skill `review-character` viết cho **skin chibi topview** (người/thú cầm skill, 3 cấp Lv1–3, phối cánh). Thư mục này **không chứa skin như vậy**: có NPC (đầu bếp), mascot/sinh vật và **Tượng Thần Biển** (có cấp Lv.1→Lv.4 trong UI). Vì vậy các tiêu chí về pose topview, hành động phát skill, phối cánh ghi **"Chưa kiểm tra / không áp dụng"**; tôi áp dụng phần còn lại: nhận diện, màu, render, mật độ chi tiết, tiến cấp (cho Tượng), kỹ thuật PNG.

## 1. Kết luận vòng này

Nhóm **chưa đồng bộ** và có **2 vấn đề lớn**:
1. **Tiến cấp Tượng đổi cả nhân vật** (từ chibi dễ thương sang thiếu nữ dáng cao). *(Ưu tiên)*
2. **Chất lượng file thấp/không đều**: tuong_than_bien 164px, cá bệt mờ, vài file cắt phẳng. *(Ưu tiên)*

Giữ lại làm mốc: **`ngon_lua`** (bản nguồn Mau_AI), **`rong_cam`**, **`tuong_cam`** (tham khảo): chibi đầu to, mắt lớn, bóng gel, viền rõ, nhận ra ngay ở cỡ nhỏ.

## 2. Ba câu hỏi của skill

| Câu hỏi | Trả lời |
|---|---|
| Người chơi **nhận ra ai**? | Mascot/sinh vật (`ngon_lua`, `rong_cam`) nhận ra ngay: mắt lớn, dấu hiệu riêng (sừng nhỏ, tai cánh). Đầu bếp nhận ra vai trò (mũ, áo, nồi) nhưng chung chung. **Tượng**: Lv.1 và Lv.3–4 khó nhận là cùng nhân vật. |
| Hiểu **skill phát ra bằng cách nào**? | **Chưa kiểm tra**: không có ảnh hành động hay FX. Với tượng, vật phát lực là gậy: Lv.1 gậy sò + cầu nước, Lv.3 gậy cầu tím, Lv.4 gậy sứa; đổi hình mỗi cấp. |
| Thấy **giá trị gì khi lên cấp**? | Có (đá → ngọc → vàng tím) nhưng giá trị đến từ việc **đổi sang phong cách khác**, không phải nâng cấp cùng một nhân vật. |

## 3. Tiến cấp Tượng Thần Biển (so riêng từng bước)

Thứ tự thấy trong UI: Lv.1–2 = `tuong_than_bien` (đá/ngọc trai) → Lv.3 = `tuong_ngoc` (màn 7) → Lv.4 = `tuong_vang_tim` (màn 8). Màn 6 "Tượng tiếp theo" lại hiện **tượng cam** (`_Tham_khao/tuong_cam`) ⇒ cần xác nhận thứ tự.

| Bước | Giữ được | Thay đổi | Đánh giá |
|---|---|---|---|
| Lv.1→Lv.3 | Vương miện sò, vây tai, gậy, đuôi cá, bệ | Chibi đầu to, mắt nhắm → dáng cao, mắt mở, tóc dài, vành hào quang; đá → ngọc xanh | **Ưu tiên**: nâng cấp bằng đổi tỷ lệ và biểu cảm, mất nét dễ thương |
| Lv.3→Lv.4 | Dáng thiếu nữ, gậy dài, bệ | Ngọc xanh → vàng tím, thêm tia mặt trời, vỏ sò lớn, ngọc trai, đuôi sứa | **Tinh chỉnh**: nâng giá trị rõ nhưng mật độ chi tiết rất cao |
| (tham khảo) Lv.1→`tuong_cam` | Cùng chibi, cùng mặt, cùng vương miện sò, cùng dáng tay | Đá → vàng cam, thêm sóng, san hô, bệ | **Mô hình tốt**: giữ nét riêng, nâng bằng vật liệu và bệ |

Khuyến nghị: lấy cách làm của `tuong_cam` cho cả chuỗi: **giữ phom chibi và khuôn mặt làm dấu hiệu xuyên suốt**; nâng cấp bằng chất liệu (đá → ngọc → vàng), vương miện, bệ, đạo cụ. Nếu team chủ ý đổi sang tượng người trưởng thành thì ghi rõ trong brief và đổi Lv.1 theo.

## 4. Từng asset

| Asset | Ưu tiên | Điểm nên giữ | Việc cần làm |
|---|---|---|---|
| `Tuong/tuong_than_bien` 164×156 | **Ưu tiên** | Thiết kế chibi dễ thương, vương miện sò, cầu nước | Xuất lại ≥390px từ bản nguồn Mau_AI (1101px); xóa 2 mảng teal đậm thừa sau thân; defringe viền tím; thêm bệ (đáy đang bị cắt phẳng) |
| `Tuong/tuong_ngoc` 395×515 | **Ưu tiên** | Chất ngọc xanh + viền vàng, 3 họ màu (xanh, vàng, trắng) gọn | Giữ phom chibi khi tiến cấp (mục 3); xác nhận thứ tự với màn 6 |
| `Tuong/tuong_vang_tim` 480×608 | **Ưu tiên** | Chất liệu vàng rất đắt giá | Giảm mật độ: gom về 1 khối đắt giá (vương miện hoặc bệ), cho phần còn lại yên; kiểm 100px |
| `Nhan_vat/dau_bep` 454×545 | **Ưu tiên** | Nhận ra vai trò, tỷ lệ dễ đọc | Nồi bị cắt phẳng đáy: vẽ nốt hoặc cắt gọn; đưa về ngôn ngữ chibi bóng gel của nhóm |
| `Nhan_vat/ngon_lua` 257×261 | Tinh chỉnh | Mascot mạnh nhất nhóm | Dùng bản nguồn 1094px; xác nhận vai trò: nhìn ngang tầm mắt, không topview |
| `Sinh_vat/rong_cam` 424×235 | Tinh chỉnh | Chibi, mắt xanh lá lớn, cánh tím–cam tương phản đẹp | Xác nhận đáy cắt phẳng có chủ ý |
| `Sinh_vat/ca_cam_alpha` 185×149 | **Ưu tiên** | Dáng cá và dải màu cam hồng rõ | Mờ như sơn nước, không viền: thêm viền đậm, gom vây thành mảng, alpha sạch |
| `Sinh_vat/sinh_vat_ben_tren` 199×179 | **Ưu tiên** | Ý tưởng góc nhìn từ trên xuống phù hợp bối cảnh game | Rất mờ, mép bậc thang: vẽ/xuất lại ở độ phân giải gốc |
| `Mau_AI/01_ngon_lua_AI`, `01_than_bien_AI` | Chưa chấm lỗi | Là **mẫu AI độ phân giải cao**, nguồn tốt cho 2 file sản xuất | Chỉ dùng làm nguồn; đổi tên theo quy ước nếu đưa vào bản chính |

## 5. Màu

Skill: ưu tiên ≤4, tối đa 5 họ màu; 75% màu chính / 25% màu phụ.

- `tuong_ngoc` ~3 họ (xanh ngọc, vàng, trắng/tím nhỏ), `tuong_vang_tim` ~4 họ (vàng, hồng ngọc trai, tím, trắng), `rong_cam` ~4 họ (cam, tím, xanh lá mắt, kem): **đạt**.
- `tuong_than_bien` tool báo **6 họ**, đây là **ước tính quá cao**: trục màu là trắng ngọc trai/tím nhạt (đá), cộng xanh teal, xanh lá rong, san hô cam. Nhìn bằng mắt khoảng 4–5 họ, nằm trong giới hạn. Cờ này nên bỏ qua.
- Tỷ lệ 75/25 chưa đo được trong tool; mắt thấy các tượng đều có 1 màu chủ đạo rõ.

## 6. Nguyên bản

**Chưa đối chiếu được.** Không có mẫu thị trường nào để so; ngoài ra chưa thấy dấu hiệu nổi bật trên hình: đầu bếp, lửa mascot, rồng con, nữ thần biển đều là mô-típ chung. Muốn kết luận cần team cung cấp danh sách nhân vật/IP cần đối chiếu (đặc biệt `rong_cam`, `ngon_lua`).

## 7. Đồng bộ lại nhóm Character (đề xuất để duyệt)

1. **Một ngôn ngữ cho nhóm mascot/NPC/sinh vật:** chibi 2–2,5 đầu, mắt lớn có highlight, viền ngoài đậm tông tối, bóng gel (mốc `ngon_lua`, `rong_cam`, `noc_xanh`).
2. **Họ Tượng:** giữ khuôn mặt, vương miện sò, tay cầm gậy; đổi cấp bằng vật liệu + bệ + đạo cụ (mốc `tuong_cam`).
3. **Kích thước:** cùng ô cho cùng loại (Tượng ~390–480px chiều rộng); không để file thật nhỏ hơn bản nguồn.
4. **Kỹ thuật:** alpha sạch, không viền tím/vàng, không mảng thừa, không cắt phẳng trừ khi có chủ ý, tên file snake_case.
5. **Chuẩn hóa nguồn:** khi có bản Mau_AI độ phân giải cao, xuất file sản xuất từ đó, không dùng bản thu nhỏ.

## 8. Chưa kiểm tra / cần team xác nhận

- Skin topview chibi (pose theo mẫu top-view, hành động phát skill, Lv1–3 skin, phối cánh): **không có asset trong thư mục** nên chưa kiểm.
- Trong ô shop, preview, màn bắn cá: chưa kiểm (chỉ có 10 ảnh UI tĩnh).
- Vai trò của `ngon_lua`, `rong_cam`, `dau_bep` (mascot UI hay skin chơi được) quyết định có cần topview hay không.
- Thứ tự tượng: tượng cam (màn 6) vs tượng ngọc (Lv.3, màn 7).
