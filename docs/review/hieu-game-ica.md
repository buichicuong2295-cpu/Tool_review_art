# Hiểu game ICA (chơi bản QA của dev)

Nguồn: bản `Gun_skin_UI` chạy trên máy, server QA cục bộ. Ảnh chụp: thư mục `game_shots/`.
Chưa xem hết: Bắn bi, vòng quay, cài đặt, hồ sơ người chơi, các popup sự kiện (hội viên, ưu đãi, nạp tích lũy).

## Luồng chơi
Sảnh → chọn đảo (Đảo Thường) → phòng bắn cá (cá nhìn từ trên xuống) → thoát có hỏi xác nhận → màn "Tổng kết".

## Các khu đã xem
| Khu | Có gì |
|---|---|
| Sảnh | Thanh tài nguyên (vàng, kim cương, sò), thẻ người chơi, linh vật lửa `ngon_lua` bấm được, Bắn bi (trái), Minigame (phải), đảo giữa màn, 5 nút dưới: Hộp thư, Cửa hàng, Nhiệm vụ, Túi đồ, Bạn bè |
| Cửa hàng | "Shop danh vọng" mua bằng sò: Hồng Tâm 20, Đạn Đôi 20, Đóng Băng 30, Rã Đông 10. Tab: Vật phẩm, Ngoại trang, Hồ Cá (hai tab sau trống trong bản QA) |
| Nhiệm vụ | Popup khung xanh nước, tiêu đề dải ruy băng. Khi xong hết có thông báo làm mới lúc 0h, 11h, 18h |
| Túi đồ · Vật phẩm | Mảnh Túi Mù, Bomb, Siêu Bomb, Buff 25/50/100, Đạn Đôi, Hồng Tâm, Đóng Băng, +100% EXP, Chống Bomb, Rã Đông. Icon hiện nhỏ, khoảng 55–75 px |
| Túi đồ · Ngoại trang | 3 tab: **Súng** (Rồng Lửa, Ca Sĩ Nhí, Thần Kiếm, Vịt Vàng, Thần Bài), **Cánh** (Hồ Điệp, Thiên Sứ, Thần Long, Dơi, Tiên...), **Đạn** (thực chất là đuôi đạn: Rồng Lửa, Hoàng Kim, Rồng Xanh, Tim Hồng, Hỏa Lôi...) |
| Túi đồ · Hồ Cá | Nền hồ và cá sưu tầm (Tiên Cá Vàng, Cá Đuôi, Cá Tên Lửa, Sao Biển, Cá Đèn Lồng), có thanh tiến độ, cộng EXP |
| Skin sự kiện | "Bộ sưu tập skin" chia theo độ hiếm (Thường, Hiếm...), có trạng thái đã sở hữu / chưa |
| Phòng chơi | Cá nhìn từ trên xuống, nền hang biển tối, súng skin ở góc dưới trái, thanh 4 vật phẩm phía trên, nút Mua nhanh, bắn thì đạn có hiệu ứng vàng, trúng cá thì cộng vàng |

## Điều game cho biết về luật review
- **NV-09:** `ngon_lua` là linh vật ở sảnh, không phải skin chơi được. Skin chơi được nằm ở Ngoại trang → Súng (Rồng Lửa, Ca Sĩ Nhí, Thần Kiếm, Vịt Vàng, Thần Bài). Chưa thấy `rong_cam`, `dau_bep` trong các màn đã xem.
- **Icon "hình đuôi" trong tool** (`hinh_duoi_rong_lua`, `rong_xanh`, `tim_hong`) là icon **đuôi đạn** ở tab Đạn.
- **Độ nét:** icon trong game hiện 55–75 px, nên bản dev nhỏ (80–120 px) đủ nét. Nên chấm độ mờ theo cỡ hiển thị trong game, không theo kích thước file.
- **Hai kiểu giao diện cùng tồn tại:** khung xanh nước sáng (sảnh, cửa hàng, nhiệm vụ, túi đồ vật phẩm) và khung tím xanh đậm (khung xem trước Ngoại trang, Bộ sưu tập skin). Liên quan PP-07: kiểu đậm dùng cho khu skin, kiểu sáng dùng cho khu thường.
- **Nhân vật trong phòng chơi:** nhìn từ trên xuống, đúng với NV-03 (góc nhìn từ trên cao).

## Việc chưa làm
Bắn bi, vòng quay, minigame, hồ sơ, cài đặt, popup sự kiện (hội viên, ưu đãi, nạp tích lũy, cống hiến) để đối chiếu PP-07.

## Bổ sung (lượt chơi thứ hai)
- **Menu góc trái trên:** Cài đặt, Thư viện cá, Đại Hải Trình, Chit, Đăng xuất.
- **Thư viện cá (Đảo Thường):** sách có hình và hệ số thưởng của từng cá (Cua Jackpot, Rồng, Tiên Cá Quá, Mèo Thần Sầm, Cóc Vàng, Cá Thần Tài, Tiên Cá Vàng, Cá Hổ, Tam Vỹ Hồ, Phượng Hoàng, Cá Đèn Pin, Tiên Cá Học Sinh...).
- **Phong cách nhân vật không thuần chibi:** các "Tiên Cá" (Tiên Cá Vàng, Học Sinh, Hồng, Đỏ) và nàng tiên cá ở sảnh vẽ phong cách anime, trong khi cá và sinh vật nhỏ là cartoon. Cần xác nhận với team khi viết luật nhân vật (NV-01).
- **Bản QA bị giới hạn:** Minigame báo "Chưa có", vòng quay "đang bảo trì", tab Ngoại trang và Hồ Cá của cửa hàng trống. Server QA chỉ hỗ trợ phần skin súng.
- **Nút CHEAT (bản QA):** cộng 1.000 ngọc trai đen, cộng 1 triệu vàng (tài nguyên thử), gọi/hạ boss, vào bàn chơi.
- **Chưa xem được:** popup hội viên, ưu đãi, nạp tích lũy, cống hiến (không có trong bản prototype).
