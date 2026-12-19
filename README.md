# Art Studio

Ứng dụng review artwork tiếng Việt cho đội ngũ mỹ thuật game mobile. Bản bàn giao chạy cục bộ. SQLite lưu metadata, vùng, phép đo, góp ý, phiên bản và thư viện. Ảnh gốc nằm trong `data/images/` và được trả về nguyên byte, kể cả alpha. Bản cục bộ dùng chung quyền trên máy chủ và lắng nghe ở loopback.

## Tư liệu I_Ca

### Mốc làm việc ngày 15/12/2026

Đã xuất tài nguyên từ bản Godot `5a46fddb` trước khi rút gọn cho prototype Gun Skin. [Đồng bộ I_Ca](http://127.0.0.1:3000/?ica=1) có 9.804 mục, giữ nguyên 7 nhận xét cũ. Chưa duyệt mẫu hay chấm hàng loạt cho dữ liệu mới.

- [Kho gốc](data/ica-export/I_Ca-5a46fddb.zip) gồm 13.063 tệp. [Gói PNG](data/ica-export/Sprite-5a46fddb.zip) gồm 7.987 sprite, đủ 6.633 mục trong `frame_index`.
- [Mục lục theo màn](data/ica-export/Thu_vien/I_Ca.md) gồm 199 trạng thái QA offline thuộc 24 nhóm. Đã kiểm tra 398 liên kết. [Bảng tra cứu](data/ica-export/Tra_cuu_art.csv) nối ảnh với màn và cảnh nguồn.
- [58 vùng cắt vượt khung atlas](data/ica-export/Vung_cat.csv) đều nằm ngoài `frame_index`. Giữ nguyên dữ liệu nguồn. Tài nguyên chỉ tải từ máy chủ live chưa được xác minh.

**Tiếp tục ngày 16/12** — Mở tab **UI**, tìm **Art theo màn** để cùng xem ảnh theo ngữ cảnh và bàn về cách rà đồng bộ trước khi đánh giá hàng loạt.

### Sử dụng kho tư liệu

Mở **Đồng bộ I_Ca** trong menu hoặc mục **Thêm** trên điện thoại. Chọn phát hiện để xem đúng ảnh, phóng to vùng cần kiểm tra và xuất danh sách CSV. Tab **Màn hình** tìm được nội dung bản chữ. Tab **Icon** có chế độ mô phỏng 40 px.

Chạy `npm run ica:scan` khi thay tư liệu trong `E:/Nguyen_lieu_game` hoặc `npm run ica:scan -- "D:/ThuMucKhac"` với cùng cấu trúc. Quét 5 thư mục ảnh và thư mục Text. Tách _Tham_khao và Mau_AI khỏi bộ làm việc. Bản xem trước, danh mục và báo cáo I_Ca.md nằm trong `data/ica-audit`. Chỉ dùng máy chủ cục bộ cho tư liệu nội bộ.

Các nhận xét trong `scripts/ica-findings.mjs` được biên soạn theo phiên bản ảnh đã xem. Khi quét lại, chỉ giữ nhận xét khớp đủ các ảnh theo mã nội dung. Ảnh mới cần được rà riêng. Lệnh quét không gọi AI, không nhập artwork, tạo phiếu sửa hay duyệt mẫu.

## Chạy ứng dụng

Dùng Node.js 22.13 trở lên. Tại thư mục dự án, chạy:

```powershell
npm.cmd install
npm.cmd run dev
```

Mở [Art Studio](http://127.0.0.1:3000). Lệnh cho bản Next.js production là `npm.cmd run build` rồi `npm.cmd start`.

Máy bàn giao ở chế độ hạn chế tải gói npm. Tại máy này có sẵn dependency từ bộ nhớ đệm để chạy `npm.cmd run local`. Chế độ đó dùng Node.js và esbuild để phục vụ cùng giao diện React, cùng route handler và cùng SQLite, dùng chung dữ liệu với chế độ Next.js. Chỉ chạy một chế độ ở cùng một cổng. Chạy lại lệnh khi cần mở ứng dụng sau khi máy chủ đã dừng.

- `npm.cmd run demo` nạp 7 nhóm asset hư cấu, 3 mẫu và 2 góp ý mẫu vào workspace đang mở. Lệnh bỏ qua workspace đã có dấu dữ liệu demo.
- Để bắt đầu bằng một kho riêng, đặt `$env:ART_DATA_DIR = 'data/team'` trong PowerShell trước khi chạy server. Có thể dùng đường dẫn tuyệt đối để đặt nơi lưu cố định.
- Để sao lưu, dừng máy chủ rồi sao chép cả thư mục dữ liệu. SQLite và thư mục ảnh cần đi cùng nhau.
- Nếu đổi cổng local, dùng `$env:PORT = '3100'` và đặt `$env:ART_STUDIO_URL = 'http://127.0.0.1:3100'` trước khi chạy lệnh demo hoặc đánh giá.

## Dọn Kho artwork

Để dọn Kho artwork, bấm biểu tượng thùng rác trên thẻ hoặc dùng **Chọn nhiều**. Nút **Chọn ảnh demo** chỉ chọn các nhóm demo đang hiển thị. Mở **Thùng rác** để khôi phục cả nhóm cùng các phiên bản, ảnh gốc và góp ý.

## Chọn model review

Mở **Model review** ở thanh bên hoặc bấm **Đổi model** trong bàn review. Lựa chọn được lưu trong SQLite cùng workspace. Nút **Review bằng AI**, nhận diện ảnh và đề xuất bài học sẽ dùng nguồn đã chọn. Góp ý mới ghi lại nguồn và model thực tế.

**Review bằng AI** tự áp dụng hướng dẫn **Game Art Director** có sẵn trong Art Studio. Hệ thống ưu tiên loại của vùng đang chọn, dùng loại của toàn ảnh khi không có vùng đã phân loại và giới hạn góp ý theo tiêu chí được chọn. Cả Codex cá nhân và OpenAI API đều dùng cùng hướng dẫn.

**Nhân vật**, **Icon** và **Art Effect** được review độc lập. Nếu vùng chọn thuộc một trong ba loại này, AI xem riêng artwork hoặc vùng tương ứng. **UI**, **Background** và **Font / Text** dùng ảnh trong ngữ cảnh và các ảnh liên quan để xét vị trí sử dụng, độ tách nền và khả năng đọc. Khi cần kiểm tra icon đã đặt trên màn game, review screenshot dưới loại UI hoặc Background.

**Review Game Icon** tự áp dụng khi góp ý và chấm điểm loại **Icon**, kể cả vùng icon trong ảnh UI. Với ảnh mới, AI vẫn review dáng, mảng sáng tối và chi tiết nhận diện khi chưa có mẫu duyệt. Khi chọn **Nhận diện icon khi thu nhỏ**, AI xem icon ở cỡ đã khai báo hoặc cỡ mô phỏng 40 px. Mẫu icon đã duyệt mà tool dùng làm căn cứ có bản xem thử cùng cỡ.

Kết quả AI đặt artwork cạnh góp ý có số tương ứng trên ảnh. Tool tự lấy mẫu đã duyệt phù hợp làm căn cứ và áp dụng skill theo loại art, vùng và tiêu chí. Mở **Đã duyệt** để xem ảnh mẫu hoặc **Thư viện chuẩn art** để quản lý quy tắc.

- **Game Visuals** bổ sung kiểm tra độ rõ ở kích thước game, tương phản và các dấu hiệu trạng thái ngoài màu ở các tiêu chí liên quan. [Nguồn Game Visuals](https://github.com/myshenoy/skills-open-source/blob/main/game-visuals/SKILL.md)
- **Art Director và quay phim game** bổ sung góc nhìn, điểm nhìn hoặc ánh sáng theo tiêu chí khi tên, màn hoặc mục đích của ảnh cảnh được ghi là cutscene hay cinematic. [Nguồn Art Director](https://github.com/stefanoferrao/art-director-skill/blob/main/art-director/SKILL.md)
- **Critique Composition** bổ sung kiểm tra cân bằng, khoảng trống, nhịp lặp và cách nhóm nội dung khi review bố cục. [Nguồn Critique Composition](https://github.com/Owl-Listener/designer-skills/blob/main/visual-critique/skills/critique-composition/SKILL.md)

**Chấm điểm bằng AI** dùng một skill chính cho mỗi lượt. Khi chấm lại cùng ảnh, vùng, tiêu chí và mẫu, hệ thống luân phiên các skill phù hợp nếu có nhiều lựa chọn. Ghi rõ ảnh được tạo bằng AI hoặc là sprite sheet trong trường **Mục đích** để xem xét phần kiểm tra sản xuất tương ứng. Mỗi lượt lưu skill đã dùng và căn cứ cho từng phần điểm. [Nguồn Art Evaluation Rubric](https://github.com/wiztools/skills/blob/main/art-evaluation-rubric/SKILL.md) · [Nguồn Game Image Generation Rules](https://github.com/Yuki001/game-dev-skills/tree/main/skills/game-image-generation-rules)

Khi chấm icon, mục 20 điểm đánh giá độ rõ trên bản xem thử thu nhỏ tối đa 64 px cạnh dài. Khi chấm nhân vật hoặc hiệu ứng độc lập, mục này đánh giá độ rõ của chính artwork.

### Codex cá nhân

Chọn **Codex cá nhân** rồi bấm **Kết nối tài khoản ChatGPT**. Mở trang đăng nhập được tạo, hoàn tất trên trang chính thức của OpenAI, sau đó quay lại **Kiểm tra kết nối** và **Lưu model**. Danh sách lấy từ Codex và lọc các model hỗ trợ ảnh. Có thể chọn model mặc định của tài khoản.

Art Studio dùng Codex App Server qua stdio. Máy cần bản Codex CLI chính thức có hỗ trợ App Server. Nếu ứng dụng không tìm thấy chương trình, đặt đường dẫn tuyệt đối tới chương trình trong `ART_CODEX_BIN` ở `.env.local` rồi khởi động lại. Phiên kết nối dùng hồ sơ riêng trong `data/.codex-review/`. Giữ thư mục này riêng tư khi chia sẻ bản sao lưu. [Tài liệu Codex App Server](https://learn.chatgpt.com/docs/app-server)

### OpenAI API

Sao chép `.env.example` thành `.env.local`. Đặt `OPENAI_API_KEY` trên máy chủ và khởi động lại. `OPENAI_REVIEW_MODEL` là giá trị ban đầu trước khi chọn model trong web. Khi dùng nhận diện, review hoặc đề xuất bài học, backend gửi ảnh được chọn, mẫu và ngữ cảnh cần thiết tới OpenAI Responses API. Các lượt thủ công dùng dữ liệu cục bộ.

Giao diện hiện “AI đã cấu hình” khi có key. Quyền model, hạn mức và kết nối được kiểm tra khi gửi yêu cầu. Khi gặp lỗi, ứng dụng hiển thị thông báo để họa sĩ tiếp tục thủ công. [Tài liệu Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)

## Review asset đầu tiên

1. Tải tối đa 16 ảnh mỗi lần. Nhập loại, màn hình, mục tiêu và phiên bản nếu biết. Dùng **Tải bản mới** khi nhập thêm phiên bản của cùng asset. Điền **Thứ tự bản art** theo lịch sử thực tế nếu nhập bản cũ sau.
2. Mở ảnh, chọn **Nhận diện ảnh** hoặc bật **Vẽ vùng** và kéo trên ảnh. Chọn một vùng hoặc **Toàn ảnh**, rồi chọn tiêu chí. Tab **Ngữ cảnh** dùng để gắn screenshot, background, layer và nhập kích thước trong game.
3. Kiểm tra các mẫu được chọn. Mỗi mẫu phải đã duyệt và cùng tiêu chí. Loại vùng, giới hạn màn hình và style lọc bớt mẫu. Mục tiêu, phạm vi và màn hình giúp xếp hạng mẫu phù hợp. Dùng **Góp ý thủ công** hoặc **Review bằng AI**. Công cụ chấm màu và đo hai điểm lưu kết quả trên ảnh gốc. Các ô vùng do AI là ước lượng và có thể vẽ lại.
4. Trong **Bàn review**, chọn artwork bên trái hoặc dùng **Đổi ảnh** trên màn nhỏ. Chọn số trên ảnh để xem chi tiết vùng. Ba góp ý ưu tiên được hiển thị trước. **Ẩn đánh dấu** cho xem ảnh gốc.
   - Tích **Thêm vào phiếu** rồi chọn **Yêu cầu sửa**. Xem lại các vùng, tải ảnh chú thích nếu cần và bấm **Lưu vào Danh sách sửa**. **Xem sau** giữ lựa chọn nháp khi chuyển ảnh trong phiên làm việc, tải lại trang sẽ bỏ phần nháp.
   - Các đề xuất chưa xác nhận vẫn ở Bàn review. Danh sách sửa gồm việc đã xác nhận và phiên bản đang sửa hoặc chờ duyệt lại. Tải bản sửa, so với bản trước và dùng **Ghi duyệt lại** để liên kết kết quả với vấn đề gốc.
5. Bấm **Chốt bản art**. Các tiêu chí đã xác nhận đạt hoặc đã duyệt lại được điền vào **Dùng bản này làm mẫu cho…**. Ghi lý do và xác nhận phạm vi từng tiêu chí. Ca chốt thiếu lý do vẫn có lịch sử. Có thể mở **Thư viện chuẩn art** để tạo đề xuất và xác nhận sau. Quy tắc thay thế có phiên bản riêng. Review cũ giữ bản chụp quy tắc đã dùng.

## Nghiệm thu

Lõi review và chấm điểm AI tự áp dụng hướng dẫn **Review Character** cho artwork hoặc vùng **Nhân vật**. Với **UI có nhân vật**, các tiêu chí về dáng, pose, chi tiết và render tập trung vào nhân vật, còn tiêu chí bố cục và màu của toàn màn theo ngữ cảnh UI. Với sheet đủ cấp, so từng bước lên cấp ở cùng góc, cỡ và pha. Ghi ngữ cảnh game bắn cá trong tên game, tên màn hoặc mục đích để dùng các mốc top view và bảng màu của brief này.

### Skill và kiểm tra UI/UX

| Công việc | Skill đã cài | Khi dùng trong Art Studio |
| --- | --- | --- |
| Thiết kế và xây web | `impeccable`, `design-taste-frontend` (Taste Skill), `emil-design-eng`, `prototype`, `pick-ui-library` | Impeccable cho luồng thao tác, phân cấp và bố cục. Taste Skill cho tính nhất quán và kiểm tra bằng trình duyệt. Emil cho chi tiết điều khiển. Prototype để so phương án. Pick UI Library khi cần chọn thư viện. |
| Web mobile và thao tác chạm | `mobile-native`, `gestures`, `apple-design` | Kiểm tra vùng an toàn, bàn phím, nút chạm, kéo thả và chuyển động có thể ngắt. |
| Rà UI/UX mặc định | `design-review`, `critique-composition`, `break-ui`, `fix-layout-shift`, `learn-taste` | Rà luồng và bố cục, thử dữ liệu dài hoặc trống, kiểm tra nhảy bố cục và ghi nhận quy ước đã được xác nhận. |
| Chuyển động web | `animate`, `animation-performance`, `animation-vocabulary`, `choreograph`, `find-animation-opportunities`, `improve-animations`, `remove-animations`, `review-animations` | Thiết kế, gọi tên, phối hợp, đo và tiết chế chuyển động. Giữ các màn nhiều chữ ổn định để đọc. |
| Công cụ hỗ trợ thiết kế | `ask-emil`, `ask-sonner` | Chọn đúng skill của Emil. Tra cứu Sonner khi làm với thư viện thông báo đó. |
| Review và sản xuất game art | `game-art-director`, `art-director-cinematography`, `game-visuals`, `art-evaluation-rubric`, `game-image-generation-rules`, `review-game-icon` | Rà chất lượng art game, nhận diện icon, shot và ánh sáng, chấm điểm và kiểm tra asset đầu ra. `critique-composition` cũng áp dụng khi review bố cục game. |
| Ứng dụng native | `animate-expo`, `write-swift` | Chuyển động React Native/Expo hoặc viết Swift khi dự án có ứng dụng native. |

Mỗi lần thêm, sửa hoặc rà giao diện, áp dụng cả năm skill rà UI/UX cho màn và luồng liên quan theo [quy trình mặc định](AGENTS.md). Luồng thao tác, bố cục và phản hồi thiết kế được rà trực tiếp trên desktop và mobile.

`npm run ui:check` rà Kho artwork, Danh sách sửa, Đã duyệt, Thư viện, Thùng rác và Bàn review trên sáu kích thước ở cả hai chủ đề. Bản kiểm dùng Chrome hoặc Edge và tạo một workspace demo tạm, gồm ca góp ý và artwork trong Thùng rác. Bản kiểm phát hiện tràn ngang, thiếu tên điều khiển, ảnh lỗi, độ tương phản thấp ở các thành phần được chọn, sai chủ đề màu, mất tiêu điểm trong Hướng dẫn và lỗi kết nối không phục hồi. Có thể đặt `ART_UI_BROWSER` nếu trình duyệt nằm ở đường dẫn riêng.

`npm run ui:watch` chạy kiểm tra khi khởi động và khi lưu thay đổi trong mã giao diện. Kết quả mới nhất cập nhật ở `data/ui-audit.json`. Khi có lỗi, báo cáo ghi màn hình, kích thước và chủ đề để người sửa tái hiện. Bản kiểm chạy trong lúc tiến trình theo dõi còn mở. Các lỗi cần quyết định về thiết kế được sửa trong mã nguồn, rồi kiểm tra lại bằng trình duyệt.

`npm.cmd test` chạy A–F trên các thư mục SQLite tạm riêng. Phần kiểm tra hợp đồng request/response và lỗi 429 dùng transport mô phỏng. Để tạo các tệp thử cho giao diện, chạy `node scripts/demo.mjs --fixtures`. Các tệp vào `data/fixtures/`.

### A. Màn UI có nhân vật

Tải `ui-nhan-vat.png` lên với loại **UI có nhân vật**. Khoanh nhân vật và nút **Vào trận** thành hai vùng có loại khác nhau. Chọn từng vùng để xem bộ tiêu chí, sửa một vùng, phóng to, rồi tải lại trang. Kết quả kiểm tra tự động xác nhận vùng sửa và nguyên byte ảnh tồn tại sau khi khởi động lại.

### B. Chuẩn layout và màu

Duyệt một ảnh shop cho **Bố cục, căn lề và phân cấp chữ**. Mở ảnh shop khác cùng style, kiểm tra mẫu hiện trong tiêu chí layout. Đổi sang nhóm **Vai trò màu và cách phối màu**. Test xác nhận mẫu layout bị loại khỏi danh sách gửi và khỏi căn cứ đã lưu, kể cả khi client gửi ID đó. Review cũ vẫn hiển thị đúng phiên bản sau khi thay thế quy tắc.

### C. Giá và phần thưởng

Mở **Thẻ vật phẩm · Cửa hàng** trong demo hoặc tải `shop-loi.png`. Chọn riêng vùng **Giá mua** và **Phần thưởng**. Đối chiếu chữ “500 kim cương” và “×10 vật phẩm”, ghi quan sát, tác động và lý do xác nhận. Kết quả thủ công và dữ liệu liên kết vùng đã được kiểm tra.

### D. Nút trên nền sáng

Mở **Màn chọn tướng · Hiệp Sĩ Băng** và bấm góp ý **Vào trận**. Khung nút được làm nổi trên ảnh và phần giải thích mở ra. Kiểm tra số đo bằng công cụ **Đo khoảng cách** khi cần. Bài kiểm tra mô phỏng xác nhận số pixel do AI tự đưa ra bị lọc khỏi góp ý.

### E. Thiếu chuẩn hoặc API key

Chọn tiêu chí chưa có mẫu, sau đó thử **Review bằng AI** khi chưa có key. Ứng dụng hiện đúng thông báo và vẫn cho lưu góp ý thủ công. Kiểm tra tự động bao gồm HTTP 503 khi thiếu key và lỗi OpenAI 429 mô phỏng.

### F. Chốt và tìm lại ca shop

Cần ít nhất hai bản của cùng asset. Dùng `shop-loi.png` làm bản trước và `shop-dat.png` làm bản sau. Xác nhận lỗi giá trên bản trước, mở bản mới và ghi kết quả duyệt lại. Chốt bản mới với tiêu chí **Giá, tiền tệ và phần thưởng** cùng lý do duyệt. Tải `shop-moi.png` với cùng loại, màn và style. Chọn tiêu chí giá, mở mẫu vừa lưu và kiểm tra cặp trước/sau cùng hai khung vùng. Test xác nhận việc bấm chốt lại chỉ tạo một bản ghi và mẫu chỉ được dùng đúng tiêu chí.

### G. Đo chất lượng trên API thật

Chưa có kết quả đo chất lượng trong lần bàn giao vì máy chưa có API key và không gửi yêu cầu OpenAI thật. Khi máy chủ đã có key, chạy `npm.cmd run evaluate` để review ba ca thử. Lệnh dùng ảnh demo hư cấu, tạo một phiên bản style riêng để cô lập mẫu, lưu góp ý AI, mẫu đã dùng và nhãn chuẩn theo từng lượt trong `data/nghiem-thu-g-*.json`. Sau đó mở từng lượt review trên web để kiểm tra vùng và nội dung.

| Ca | Kỳ vọng | Phát hiện đúng | Bỏ sót | Báo nhầm |
| --- | --- | --- | --- | --- |
| Shop đạt | Giá nằm trong nút Mua và lượng nhận có nhãn riêng | Chưa đo | Chưa đo | Chưa đo |
| Shop có lỗi | Giá dễ lẫn với lượng nhận và nút không nhắc giá | Chưa đo | Chưa đo | Chưa đo |
| Skin sự kiện | Palette nóng và VFX lửa là ngoại lệ có chủ ý | Chưa đo | Chưa đo | Chưa đo |

Đếm mỗi lỗi khớp quan sát và đúng vùng là một phát hiện đúng. Ghi lỗi đã gắn nhãn nhưng thiếu trong phản hồi vào cột bỏ sót. Ghi cảnh báo sai căn cứ hoặc sai vùng vào cột báo nhầm. Lượt nào lỗi API cần đánh dấu riêng trước khi tổng hợp.

## Artwork hư cấu

Sáu ảnh trong [demo/art](./demo/art/) lấy từ một contact sheet tạo bằng ImageGen tích hợp. Fixture UI ghép thêm giao diện có nhãn rõ để kiểm tra các ca nghiệm thu.

<details>
<summary>Prompt ImageGen</summary>

Create a single clean 3 columns x 2 rows contact sheet of six polished indie mobile fantasy game concept-art thumbnails. 3:2 landscape canvas, exact equal square tiles, edge to edge, no divider gaps, no lettering, watermark, logos or borders. Each tile is an independent centered composition. Top left: blue-haired female ice knight with glowing cyan crystal sword, dark silver armor and pale fur in blue ice cavern, three-quarter full figure. Top middle: dark lavender medieval fantasy game store mockup, rich purple crystals in ornate gold-trimmed item slot, gold coin embellishments. Top right: three glowing green faceted magic gems over dark forest-green pedestal. Bottom left: atmospheric purple moonlit enchanted forest landscape, silhouetted birch, luminous violet flora and rocky path. Bottom middle: powerful red-haired fire knight with flame-etched gold armor, flames, red/orange environment. Bottom right: bright blue delphinium magical potion in ornate metallic bottle, indigo background and a small blue light. Cohesive painterly 3D game key art, detailed readable silhouettes, saturated focal colors and dark surroundings. Tile compositions fill their own squares and never spill across edges.
</details>
