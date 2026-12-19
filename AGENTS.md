# Art Studio

Game của team là game casual trên điện thoại. Khi tạo art, review hay chấm điểm, ưu tiên hình ảnh rõ ràng, sạch và dễ nhìn ở kích thước hiển thị. Chọn phong cách cartoon làm mặc định. Có thể dùng cartoon 2D hoặc 3D tùy asset và ngữ cảnh.

Nền tảng cartoon của team là dáng rõ, bo tròn dễ thương và khối đơn giản. Cách đi nét, lên màu, đổ bóng và render có thể khác theo game hoặc họa sĩ. Khi dùng ảnh tham khảo, xác định ảnh thể hiện nguyên tắc chung nào và đặc điểm nào thuộc riêng cách vẽ của mẫu. Lưu các đặc điểm riêng theo phạm vi người dùng xác nhận.

Khi chỉnh giao diện web Art Studio, dùng bộ [skill của Emil Kowalski](https://github.com/emilkowalski/skills) theo tác vụ. Dùng `emil-design-eng` cho phản hồi khi bấm và trạng thái điều khiển, `review-animations` để rà chuyển động, `break-ui` để thử dữ liệu dài, rỗng và tiếng Việt ở khung hẹp. Giữ hai bảng màu Sáng/Tối, bề mặt phẳng, bo góc 18 px và dấu ✓ cho bộ lọc đang chọn. Chuyển động cần hỗ trợ thao tác, tôn trọng chế độ giảm chuyển động và giữ đường điều hướng bàn phím rõ ràng.

Tạo điểm nhấn chuyển động ngắn khi mở điều khiển và nhận xác nhận hoàn tất. Tiết chế ở thao tác lặp. Giữ chữ và bố cục ổn định trong kết quả AI, góp ý, bảng điểm, lịch sử và hướng dẫn để nội dung dài dễ đọc.

Đồng bộ góc bo của bảng xổ xuống với ô chọn, lấy Mẫu chuẩn đối chiếu làm tham chiếu về nền và cách bo góc. Bảng xổ xuống và dòng đang chọn dùng cùng quy ước bo 18 px.

Popup dài bo 18 px đều ở cả bốn góc. Đặt thanh cuộn bên trong phần nội dung để mép popup giữ được đường bo ở cả hai bên.

Dùng [Impeccable](https://impeccable.style/docs/) để rà và chỉnh giao diện Art Studio. Dùng `critique` để tìm chỗ làm chậm luồng review, `distill` để thu gọn thao tác phụ, `audit` để kiểm tra khả năng tiếp cận, hai giao diện màu và bố cục trên khung hẹp. Ưu tiên ảnh, điểm đã lưu, góp ý và thao tác chốt bản.

Dùng [Taste Skill](https://github.com/Leonxlnx/taste-skill) để rà hệ thống giao diện, thứ tự thao tác, câu chữ và bố cục ở nhiều kích thước. Áp dụng cho không gian làm việc Art Studio theo các quy ước trên, với ảnh artwork thật, tác vụ review và trạng thái thực tế làm căn cứ.

## Rà UI/UX mặc định

Khi thêm, sửa hoặc rà giao diện Art Studio, luôn áp dụng đủ năm skill dưới đây cho màn và luồng liên quan trên desktop và mobile. Tự áp dụng trong mỗi lượt làm UI.

- `design-review` — Mở màn thực tế, đi qua tác vụ chính và xem người mới có nhận ra việc cần làm tiếp hay không.
- `critique-composition` — Xem toàn khung rồi kiểm tra thứ tự nhìn, nhóm nội dung, căn lề và khoảng cách ở cả hai giao diện màu.
- `break-ui` — Thử tên dài có dấu tiếng Việt, danh sách rỗng, dữ liệu thiếu và nhãn dài phù hợp với màn. Dùng dữ liệu kiểm thử để rà khung hẹp.
- `fix-layout-shift` — Rà vị trí của chữ, ảnh và nút lúc tải hoặc sau thao tác. Với nội dung tải bất đồng bộ, thử tải chậm và tắt bộ nhớ đệm để kiểm tra chuyển dịch ngoài dự kiến.
- `learn-taste` — Đối chiếu với các quy ước đã ghi trong dự án. Khi người dùng xác nhận một quyết định thiết kế có thể áp dụng lại, cập nhật quy ước tương ứng để lần sau tự dùng.

Khi sửa giao diện, chạy `npm run ui:check` và xử lý lỗi tái hiện được trước khi bàn giao. Dùng `npm run ui:watch` để cập nhật `data/ui-audit.json` mỗi khi mã giao diện thay đổi. Khi phát hiện lỗi mới, kiểm tra lại trên đúng màn, kích thước và chủ đề màu, sửa nguyên nhân và bổ sung phép kiểm hồi quy khi bộ kiểm hiện tại chưa bao phủ lỗi. Dùng mục **Skill và kiểm tra UI/UX** trong README để chọn skill bổ sung theo nhiệm vụ.

## Kinh nghiệm review art

Khi viết và hiển thị kết quả review, tóm gọn theo hạng mục và tiêu chí đang xét. Đưa ý chính và cách chỉnh cụ thể thành gạch đầu dòng, mỗi ý một câu ngắn. Cho mở căn cứ và cách kiểm tra khi cần. Ưu tiên những góp ý có tác động lớn để team dễ đọc và biết việc cần làm tiếp.

Khi hiển thị kết quả review, đặt ảnh có đánh dấu và nội dung góp ý cùng một khung. Dùng cùng số trên vùng ảnh và góp ý tương ứng. Chọn từ ảnh hoặc phần góp ý đều làm nổi đúng vùng để người xem nhận ra phần được nhắc tới. Giữ từng số và vùng bấm tách nhau kể cả khi các vùng ảnh chồng lên nhau.

Trong Bàn review, bố trí danh sách art bên trái, artwork ở giữa, góp ý và ảnh chi tiết vùng bên phải. Giữ thao tác quyết định phía dưới. Người duyệt chọn các mục cần giao vào phiếu sửa trước khi lưu. Trên màn nhỏ, dùng nút Đổi ảnh và cho phép chuyển giữa ảnh và góp ý.

Trong luồng review, ưu tiên ảnh đang xét và những điểm cần chỉnh. Tool tự chọn mẫu đã duyệt phù hợp và kết hợp với skill để nhận xét trên ảnh đang review. Quản lý mẫu chuẩn từ các mục Đã duyệt và Thư viện chuẩn art. Mở đối chiếu phiên bản trước và sau từ Lịch sử khi kiểm tra bản sửa.

Review **Nhân vật**, **Icon** và **Art Effect** dưới dạng artwork độc lập. Với vùng thuộc ba loại này trong một ảnh ghép, xem riêng vùng đã chọn. Với **Icon**, dùng Review Game Icon để xét dáng, sáng tối và chi tiết nhận diện theo đúng tiêu chí. Review **UI**, **Background** và **Font / Text** trong ngữ cảnh sử dụng. Xét sự tương tác với nền, vị trí đặt, chữ hoặc hiệu ứng trong các lượt có ngữ cảnh. Khi thiếu ảnh ghép, nêu phần cần kiểm chứng ở ngữ cảnh tương ứng.

Khi người dùng góp ý về mỹ thuật hoặc thiết kế trong dự án này, lưu điều họ trực tiếp xác nhận vào **Kinh nghiệm review** trong cùng lượt làm việc. Ghi ngắn gọn điều nên giữ hoặc cách chỉnh, vai trò của art, phạm vi áp dụng và ngoại lệ nếu người dùng có nêu. Chi tiết đề xuất thêm của trợ lý chỉ là gợi ý. Khi người dùng sửa một bài học đã có, cập nhật mục cũ.

- Dữ liệu kinh nghiệm nằm trong SQLite của Art Studio. Đọc `knowledge` qua `GET http://127.0.0.1:3000/api/studio`. Khi nhận feedback trong chat, gửi `POST` JSON đến cùng địa chỉ với `action: "saveReviewKnowledge"`, `title`, `lesson`, `scope`, `kinds` và `criteria`. Gửi `id` của mục hiện có để cập nhật. `screen` là giới hạn theo màn hình và có thể bỏ qua. Lấy giá trị hợp lệ của `kinds` và `criteria` trong `lib/domain.ts`. Khi máy chủ chưa chạy, khởi động bằng `npm run local` từ thư mục dự án trước khi lưu.
- Trước khi review, chấm điểm hoặc tạo art, xem các mục đang áp dụng phù hợp với nhiệm vụ. Dùng kinh nghiệm theo đúng loại, tiêu chí và mục đích. Ví dụ theo một asset cần được áp dụng khi ca mới có cùng điều kiện. Góp ý và quyết định được lưu trong giao diện đã được tool ghi nhận tự động.
- Dùng `projectWide: true` khi lưu định hướng đã được người dùng xác nhận cho toàn dự án. Sửa mục `dinh-huong-art-casual-mobile` khi người dùng cập nhật định hướng casual mobile.
- Quyết định chọn một phương án dùng cho game và việc duyệt một ảnh thành mẫu chuẩn trong thư viện là hai thao tác riêng. Chỉ đổi trạng thái mẫu khi người dùng yêu cầu duyệt mẫu.
