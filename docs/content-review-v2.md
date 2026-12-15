# Kiểm tra lại 10 chủ đề sau biên tập

Ngày 14/12/2026 · Phiên bản 2 · Rà soát bằng AI · Chờ người duyệt Anh–Việt

**100/100 lựa chọn khớp với đáp án trong [bài học](../content/lessons.json).** Bốn nhóm Orca giải các phần đề đã trộn và ghi lựa chọn trước khi xem đáp án. Mỗi câu được một nhóm giải. Sau đó các nhóm đối chiếu 100 thẻ, 50 cặp A/B và 400 lời giải với [báo cáo phiên bản 1](content-review-v1.md). Không nhóm nào phát hiện hai đáp án hợp lý ngang nhau.

## Kết quả theo bài

| Bài | Chủ đề | Khớp đáp án | Số lời giải đã sửa so với bản 1 | Nội dung đã xử lý |
| --- | --- | ---: | ---: | --- |
| 01 | Thanh toán và hoàn tiền | 10/10 | 1 | Bỏ suy đoán về đơn hàng khi giải thích *replacement*. |
| 02 | Email công việc | 10/10 | 3 | Bỏ cuộc họp ngoài đề. Làm rõ hạn nộp bài và thời gian xác nhận địa chỉ. |
| 03 | Tuyển dụng | 10/10 | 3 | Nêu rõ ứng tuyển tự nguyện để loại *required*. Sửa bản dịch *recruitment* và cách mô tả cuộc gọi. |
| 04 | Lịch họp | 10/10 | 5 | Làm rõ người trả phí, thời điểm gọi, vai trò giám đốc và quyền của người dự hội thảo. |
| 05 | Vận chuyển | 10/10 | 6 | Ghi đúng 12 chai, bỏ giả định về nắp và chất lỏng, phân biệt gộp hàng với gộp thanh toán. |
| 06 | Công tác | 10/10 | 5 | Nêu rõ lịch dự kiến trước khi khởi hành. Phân biệt thời điểm tàu dừng với thời gian đỗ. Sửa bản dịch *luggage*. |
| 07 | Khách sạn | 10/10 | 2 | Phân biệt miễn phí với giảm giá, sửa bản dịch *suite* và vai người báo giờ đón. |
| 08 | Bảo trì văn phòng | 10/10 | 4 | Làm rõ *replacement*, *permanently* và *electrical*. Bỏ vai người quản lý ngoài đề. |
| 09 | Tài chính | 10/10 | 4 | Phân biệt hạn đặt cọc với việc đã thanh toán. Làm rõ chu kỳ lập hóa đơn. |
| 10 | Chăm sóc khách hàng | 10/10 | 4 | Đổi ví dụ *client*, làm rõ *feedback*, loại suy đoán về đơn vị quyết định lịch xe. |

## Câu từng gây tranh cãi

Ở bài 10, câu B của *feedback* (q-1d305e994ef1d6f9) đã được sửa thành câu sau.

> The bank redesigned the login screen in response to ___ from app users who said the buttons were hard to find.

Nhóm giải chọn **D. feedback**. Cụm *in response to* gắn việc thiết kế lại với nhận xét của người dùng. Cách hiểu *revenue* là kinh phí thiết kế lại không còn phù hợp.

## Kiểm tra bản cuối

Đợt đầu sửa 3 đề, 29 lời giải và 4 thẻ. Sau khi giải độc lập, nhóm biên tập cập nhật thêm 8 lời giải ở 7 câu. Hai chi tiết cần sửa là lời giải *frequent* ở bài 07 (q-c2e5df819686d26d) gán câu hỏi cho tài xế và lời giải *replace* ở bài 08 (q-a850ec37282a08aa) tự thêm người quản lý. Sáu lời giải còn lại thuộc các câu về *supervise*, *attendee*, *electrical*, *annually* và *publish*.

Đã đối chiếu lại theo mã câu sau lần sửa cuối. Đề và thứ tự lựa chọn trùng với bộ đề các nhóm đã giải. Mã thẻ, mã câu, nguồn, giấy phép, thứ tự lựa chọn và đáp án đều giữ nguyên so với phiên bản 1.

Lint và kiểm tra kiểu dữ liệu đều đạt. Vitest đạt 20/20, Playwright trên Chromium đạt 19/19. API chấm đúng cả 400 lượt thử gồm bốn lựa chọn của mỗi câu và trả về lời giải tương ứng với bản cuối. Cả 10 bài vẫn ở trạng thái `needs_review` theo [bảng kiểm biên tập](content.md).
