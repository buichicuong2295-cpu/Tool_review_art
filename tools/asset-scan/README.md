# Asset Scan (bổ sung cho Art Studio)

Bộ quét kỹ thuật và bàn xem lỗi **độc lập**, không đụng tới mã hay dữ liệu của Art Studio. Dùng khi cần rà nhanh cả thư mục `Nguyen_lieu_game` bằng phép đo pixel trước khi review bằng mắt.

## Khác gì `ica:scan`

`npm run ica:scan` lập mục lục tư liệu I_Ca và gắn nhận xét đã biên soạn. Asset Scan làm việc khác: **đo lỗi kỹ thuật từng ảnh** và hiện vùng lỗi để người duyệt chốt.

| Phép kiểm | Ý nghĩa |
| --- | --- |
| Chưa tách nền | Ảnh icon/nhân vật không có vùng trong suốt |
| Cắt sát mép | Hình chạm mép ở vài cạnh trong khi cạnh đối diện còn lề |
| Alpha rác, mảnh rời | Pixel gần trong suốt hoặc cụm nhỏ nằm ngoài hình chính |
| Halo, răng cưa, viền tối | Quầng sáng/tối ở rìa alpha; viền tối dễ chìm trên nền UI tối |
| Họ màu (Character) | Đếm họ màu theo quy ước ≤4, tối đa 5 |
| Mờ, lệch phong cách, lệch kích thước, file nặng | So với trung vị của cùng thư mục (độ tin cậy thấp, mặc định ẩn) |
| Trùng lặp, tên file | Hash file + hash hình; quy ước snake_case |

Các phép đo chỉ là **gợi ý**. Chỉ người duyệt mới chuyển thành góp ý cần sửa.

## Chạy

Cần Node.js 22.13 trở lên.

```powershell
cd tools/asset-scan
npm.cmd install
$env:ASSET_ROOT = 'E:/Nguyen_lieu_game'   # hoặc truyền tham số: node scan.js "D:/ThuMuc"
npm.cmd run scan
npm.cmd run serve
```

Mở http://localhost:5173. Lần quét đầu khoảng 10 giây cho ~500 ảnh, các lần sau dùng cache theo `đường dẫn + dung lượng + thời điểm sửa`.

Bàn xem có: danh sách theo mức độ lỗi, khung khoanh vùng lỗi (làm mờ phần còn lại khi chọn), đối chiếu cạnh nhau/trượt với mẫu `_Tham_khao`, cỡ hiển thị 32–96 px trên nền tối/sáng, khoanh thêm vùng bằng tay, nút Duyệt/Cần sửa/Bỏ qua và xuất `.md`/`.csv`. Phím tắt: bấm **?** trong giao diện.

Quyết định lưu ở `data/decisions.json`; `data/report.json` và `cache/` được sinh lại khi quét và không đưa lên git.

## Nhận xét có khung khoanh từ người/AI

`data/ai_notes.json` chứa nhận xét theo đường dẫn tương đối, tool gộp vào khi quét:

```json
{
  "Icon/Trang_bi_va_ngoc/ngoc_xanh.png": [
    { "type": "stray", "sev": "major", "title": "…", "msg": "…", "fix": "…",
      "boxes": [[58, 12, 19, 73]], "conf": 0.9 }
  ]
}
```

`boxes` là `[x, y, rộng, cao]` theo pixel ảnh gốc; `sev` là `blocker | major | minor`. File hiện có nhận xét cho Icon (49 file), Character (13 mục) và 1 popup UI, được biên soạn theo bản ảnh đã xem ngày 15–19/12/2026. Khi ảnh đổi, cần rà lại.

Báo cáo và tiêu chí đi kèm nằm ở [`docs/review/`](../../docs/review).

## Giới hạn

- Chỉ kiểm file đơn lẻ; chưa kiểm trong ô UI hay màn bắn cá thật.
- Chưa có tiêu chí riêng cho UI_UX, Background và Font/Text ngoài các phép kiểm kỹ thuật chung.
- Một số khung khoanh do người xem xác định bằng mắt trên ảnh thu nhỏ nên có thể lệch vài pixel.
