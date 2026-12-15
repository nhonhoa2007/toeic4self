# Chia sẻ bài Chạm Từ

Ba mẫu bên dưới **chưa đăng**. Chỉ dùng sau khi người phụ trách cho phép phát hành bài và kênh tương ứng. Thay `SITE_URL` bằng địa chỉ gốc đã cấu hình, bỏ dấu gạch chéo cuối. Mở thử trên điện thoại trước khi đăng.

## 1. Cộng đồng học tiếng Anh · Thanh toán

Bạn đã thanh toán máy in và cần giữ giấy tờ để có thể đổi hàng. Nên xin *invoice* hay *receipt*?

Hãy xin *receipt*. Biên lai xác nhận bạn đã trả tiền. Còn *invoice* liệt kê các khoản bên bán yêu cầu thanh toán. Thử phân biệt trong 5 câu công sở có lời giải tiếng Việt cùng Chạm Từ.

	SITE_URL/bai/01?src=community

## 2. Cộng đồng học tiếng Anh · Lịch họp

Cuộc họp được chuyển từ chiều lên sáng cùng ngày. Bạn viết “Can we postpone the meeting?” hay “Can we reschedule the meeting?”

Chọn *reschedule* vì giờ họp mới sớm hơn. *Postpone* chỉ phù hợp khi dời sang thời điểm muộn hơn. Bạn thử thêm 5 câu về lịch họp nhé.

	SITE_URL/bai/04?src=community

## 3. Video ngắn · Bữa sáng khách sạn

“Complimentary breakfast” trên phiếu đặt phòng có nghĩa là gì? Bạn được dùng bữa sáng mà không phải trả thêm phí. Nếu nghe “a convenient time for breakfast”, nhân viên đang hỏi giờ ăn thuận tiện cho bạn. Muốn thử cách dùng hai từ này? Mở bài Khách sạn của Chạm Từ và làm 5 câu có lời giải tiếng Việt.

	SITE_URL/bai/07?src=video

## Kiểm tra trước khi mở

- Đi từ tiêu đề mỗi bài đến `/bai/01` … `/bai/10`. Xem ví dụ của hai thẻ và ảnh PNG 1200 × 630 tại đường dẫn con `/anh`. Kiểm tra tiêu đề, ảnh và địa chỉ chuẩn dùng đúng `SITE_URL`. Chỉ bản phát hành thuộc nhóm `public` mới cho lập chỉ mục.
- Nút làm bài dẫn thẳng tới `/?lesson=01` theo mã bài và giữ kênh hợp lệ. Nút chia sẻ trên trang bài và trang kết quả chỉ gửi địa chỉ bài, bỏ kênh, điểm, mã cá nhân và mã ôn. Không đưa câu ôn vào bài giới thiệu.
- Khi ẩn bài, kiểm tra cả trang và ảnh đều ngừng hiển thị. Khi chưa có nội dung, kiểm tra trang chờ và hướng dẫn. Đặt `CONTACT_EMAIL` để hiển thị liên hệ thật.
- Nếu bản tải được duyệt và bật, kiểm tra `/huong-dan#anki`, tải tệp rồi mở liên kết luyện có `src=anki`. Dùng hồ sơ Anki Desktop riêng để xác nhận số thẻ, cập nhật và lịch ôn. Khi tắt, không có liên kết tải.
- Thử từng kênh trong hồ sơ trình duyệt riêng. Mặc định không gửi sự kiện. Khi đồng ý, kiểm tra mở bài, chấm câu, mở **Xem lời giải và ví dụ**, hoàn thành đủ 5 câu, ôn đúng hạn, gửi báo lỗi và tải thành công. Rút đồng ý rồi xóa sự kiện ở `/huong-dan#rieng-tu` trước khi xóa dữ liệu trình duyệt.

## Kiểm thử cục bộ

Dùng bản sao riêng có các phụ thuộc đã cài và không đặt `CONTENT_RELEASE_PATH`. Chạy `pnpm exec vitest run src/lib/study` và `pnpm test:e2e`. Để chạy cả ca đồng ý đo, đặt `ANALYTICS_ENABLED=1`, `COHORT=closed` và `DATABASE_URL` của môi trường thử trước khi khởi động máy chủ. Với máy chủ đang chạy, đặt `PLAYWRIGHT_BASE_URL` tương ứng rồi chạy `pnpm exec playwright test e2e/share-and-privacy.spec.ts`. Các ca gửi báo lỗi và đo lường mô phỏng phản hồi mạng, cần đối chiếu riêng với cơ sở dữ liệu thử.
