# Review Icon · `E:\Nguyen_lieu_game\Icon` (78 icon, 8 nhóm)

**Phạm vi đã kiểm:** xem toàn bộ 78 icon qua bảng tổng hợp theo nhóm (cỡ thu nhỏ) + phóng to 10 file nghi lỗi + đối chiếu hash với bản gốc của skill Icon. **Chưa kiểm:** trong ô UI thật/in-game; không có brief riêng cho từng icon nên chỉ review phần nhìn thấy. Chưa có thông số ô chuẩn chính thức: dùng 176px làm giả định (xem mục 3).
Mọi lỗi dưới đây đã ghi vào tool (nguồn "AI", có khung khoanh); mở tool → hạng mục **Icon**.

## 1. Kết luận

Bộ icon **chưa đồng bộ** thành một art hoàn chỉnh. Có 4 nhóm lỗi chính, xếp theo mức ảnh hưởng:

| Mức | Vấn đề | Số icon | Ví dụ |
|---|---|---|---|
| **Chặn vòng** | Dùng **ảnh người thật** làm avatar | 1 | `anh_dai_dien` |
| **Ưu tiên** | **Chưa dùng bản đã duyệt 12/12**: Tượng vàng (5) và Tiền tệ (4) trong thư mục giống hệt bản gốc cũ; `dong_ho_cat` vẫn kính xanh | 10 | `tuong_goi_1..4`, `tuong_than_ma`, `tuong_tien`, `dong_vang`, `kim_cuong`, `vo_so`, `vang_145k` |
| **Ưu tiên** | **Chất lượng/kích thước lệch**: nhiều icon 35–80px bị phóng, vỡ pixel; `den_than` 954×687 | ~20 | `ngoc_*`, `hinh_duoi_*`, `*_x15`, `khoa_thuoc_*`, `thong_tin` |
| **Ưu tiên** | **Lỗi file**: mảng thừa, khung bị cắt, không phải icon | 5 | `ngoc_xanh` (khối trắng), `dan_doi` (mất cạnh phải), `ho_ca` (ảnh chụp màn hình), `qua` (bóng phẳng), `sao_bien` (vạch thừa) |
| **Tinh chỉnh** | **Lệch phong cách trong nhóm**: 2 họ rương, 2–3 họ khung, cá sơn dầu, huy hiệu 3 cỡ | ~25 | xem mục 2 |

## 2. Điểm cần sửa theo nhóm

**Chien_dau_va_bo_tro (17)** — họ khung bo vuông viền cyan là nhóm lớn nhất, nên làm chuẩn.
- `buff_100/25/50` dùng khung đám mây tím/xanh/lục khác họ ⇒ đưa về khung bo vuông, phân loại bằng màu khung hoặc huy hiệu.
- Ba bản `*_x15` chỉ ~70px (gấp 2,5 lần nhỏ hơn bản thường 177px), chữ "x15" sát/chạm mép khung ⇒ xuất lại cùng ô chuẩn; tốt hơn: để UI hiển thị số, icon không in số.
- `dan_doi` mất cạnh phải của khung (cam tràn mép) ⇒ vẽ nốt cạnh, mở canvas.
- `exp` (77px, không khung) lẫn với `exp_100/500` (có khung) ⇒ chọn một kiểu.
- `phao_nhiem_vu`: nhiều chi tiết nhỏ, viền tối chìm trên nền tối ⇒ gom họa tiết, thêm viền sáng mỏng.

**Giao_dien (10)**
- `anh_dai_dien`: ảnh người thật ⇒ thay avatar vẽ/ảnh giữ chỗ trung tính (Chặn vòng).
- `bieu_tuong_canh/khung/sung`: hình xanh nhạt trên nền xanh, tương phản thấp, góc vát ⇒ tăng tương phản, bo góc theo họ khung chung.
- `khoa_thuoc_*` 42px, `thong_tin` 35px: vỡ pixel, viền bậc thang; `thong_tin_trung_sinh` 85px cùng chức năng ⇒ một cỡ chuẩn, đổi màu theo trạng thái.

**Huy_hieu_va_danh_hieu (6)** — 3 danh hiệu "2026" nhất quán (giữ làm mẫu). `huy_hieu_noc_vang` (273px) và `huy_hieu_sat` (421px) khác cỡ và khác phom ⇒ chốt một ô huy hiệu, phân hạng bằng chất liệu. `cup` vỡ hạt ở đế.

**Nhan_vat_va_sinh_vat (6)** — `ho_ca` là ảnh chụp hồ, cần vẽ icon riêng; `hinh_ho` quầng trắng hai đầu; `ca_*` nét sơn dầu/mép lông tơ khác bộ cartoon viền rõ; `sao_bien` vạch xám thừa ở đáy trái. (Gợi ý tốt: `sao_bien` là icon sạch nhất nhóm, dùng làm mốc.)

**Su_kien_va_phan_thuong (10)**
- `qua`: bóng phẳng xanh lục 64px như giữ chỗ ⇒ vẽ lại.
- Hai họ rương: `ruong_1–4`, `ruong_nhiem_vu` (kim loại, 3/4) và `ruong_vang`, `ruong_xanh`, `thung_nho` (khối phẳng, viền xanh, huy hiệu sò/XP) ⇒ chọn họ kim loại làm chuẩn (đã có 5 ô), chuẩn hóa góc, viền, hướng sáng; huy hiệu sò/XP thành lớp nhãn chung.
- `ruong_3/4`: quầng tím hồng quanh mép.
- Mốc tốt: `ruong_nhiem_vu`, `qua_bep` (có viền trắng ngoài như icon tượng vàng).

**Tien_te (5)** — 4/5 file là **bản cũ**; thay bằng `tien-te.png` đã duyệt (viền nâu dày, highlight gom mảng, nền trong suốt sạch). `vang_x1000` chưa có trong bản duyệt: dựng theo cụm vàng đã duyệt, số không đè lên khe giữa các chồng xu.

**Trang_bi_va_ngoc (12)**
- `ngoc_xanh`: khối trắng dính bên phải ⇒ xóa.
- `hinh_ngoc_do/hong` vỡ pixel, lõi gần đen; `ngoc_vang` (sắc nét nhất) là mốc cho cả họ. Hình dáng khác nhau để phân loại ngọc là hợp lý (bát giác/ngũ giác/lục giác); cần **thống nhất độ dày khung vàng và mức chi tiết**.
- Bản "trạng thái tối" chỉ giảm sáng nên chìm trên nền UI tối ⇒ giảm bão hòa + giữ viền sáng mỏng.
- `hinh_duoi_*` nhòe, không đọc ra đuôi ⇒ dựng đường bao đuôi rõ.
- `sung_vang_xem_truoc` (303px) là ảnh preview, tách khỏi nhóm icon.

**Vat_pham (12)**
- **5 tượng vàng** + `dong_ho_cat`: thay bằng bản duyệt (nền xanh navy + tia tỏa, bỏ sao trắng); đồng hồ cát phải là tượng vàng (skill ghi rõ). Ô 3 (mèo búa): kiểm lại cán và đầu búa lục giác.
- `den_than` 954×687; `nhang` 37×59; `phao` đục viền; `nguyen_lieu` (mũ đầu bếp) đã được chấp nhận, giữ.

## 3. Cách đồng bộ thành một bộ hoàn chỉnh (đề xuất để team duyệt)

Đây là **đề xuất**, chưa phải chuẩn đã duyệt; theo skill, chỉ lấy làm chuẩn khi team xác nhận.

1. **Chốt một ô chuẩn.** Đa số icon có khung đang ở ~176–178px (`exp_100`, `dong_bang`, `tuong_than_ma`, `tuong_tien`…). Đề xuất ô ngoài **176×176**, tâm chung, 4 đường giới hạn cách mép ~8px. Đo phần hình nhìn thấy (gồm viền), bỏ bóng mờ và hạt sáng. Cạnh chi phối chạm giới hạn, hình dài/hẹp chừa khoảng trống chiều kia; không kéo dãn. Xuất file @2x để phóng không vỡ.
2. **Chia 3 họ hình thức rõ ràng**, mỗi họ một quy ước:
   - **A. Ô khung (kỹ năng/buff, biểu tượng giao diện):** khung bo vuông + nền màu theo loại; cyan bevel hiện có làm chuẩn.
   - **B. Vật rời trên nền trong suốt (tiền tệ, vật phẩm, rương, ngọc, cá):** viền ngoài đậm tông tối của chính vật, highlight gom mảng, không khung.
   - **C. Huy hiệu/danh hiệu:** phom huy hiệu chung, phân hạng bằng chất liệu.
   - **Tượng vàng** giữ họ riêng: khung vàng + nền xanh navy (đã duyệt).
3. **Một ngôn ngữ render chung:** viền ngoài dày như nhau (lấy tien-te.png làm mốc), hướng sáng cố định (trên trái), highlight trắng nhỏ ở vành, bóng cam/tím đậm trong khe, bỏ nét sơn dầu và quầng nhòe.
4. **Quy tắc nền tối:** trạng thái khóa/tối = giảm bão hòa + giữ viền sáng mỏng, không chỉ hạ độ sáng.
5. **Quy trình xuất:** nền trong suốt, defringe mép (không halo), trim lề trong suốt, tên file snake_case, không in số lượng vào icon nếu UI đã hiển thị.
6. **Thứ tự làm:** (1) xử lý Chặn vòng và lỗi file → (2) thay bản đã duyệt cho Tượng vàng/Tiền tệ → (3) vẽ lại icon vỡ pixel/lệch cỡ → (4) chuẩn hóa 2 họ rương và khung buff → (5) review lại cả bộ đặt cạnh nhau trên nền tối UI, ở cỡ nhỏ nhất.

## 4. Cách kiểm lại sau khi sửa
- Đặt lại toàn bộ cùng một nền, cùng cỡ ô, bật đường gióng (căn lề/tâm) rồi tắt (so độ lớn cảm nhận).
- Xem ở 40px (cỡ nhỏ nhất giả định) và ở cỡ dùng thật; thử trên nền ô UI tối và sáng.
- Với cặp dễ nhầm (`ruong_3` vs `ruong_4`, `ngoc_*` cùng khung vàng): đặt cạnh nhau ở 40px, còn phân biệt không.
- Tool: bấm ⟳ Quét lại sau khi thay file, các lỗi đã sửa sẽ biến mất; lỗi còn lại vẫn hiện.

## 5. Giả định và điểm chưa chắc
- Kích thước 176px và họ A/B/C là suy ra từ file hiện có, chưa có thông số chính thức của team.
- Phân tích nhìn qua bảng thu nhỏ; vài lỗi nhỏ (halo, vỡ hạt) có thể nặng/nhẹ hơn ở cỡ thật.
- `dong_ho_cat` thuộc bộ tượng vàng theo ghi chú trong skill; nếu team đã đổi ý, bỏ qua mục đó.
