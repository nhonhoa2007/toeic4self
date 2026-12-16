# 10 bài thử nội bộ

[Bài 01–10](../content/lessons.json) ở phiên bản 2, trạng thái `needs_review`. Chưa có người duyệt độc lập. Tệp chứa cả đáp án và câu ôn nên chỉ đọc ở máy chủ.

Phiên bản 2 áp dụng [báo cáo rà soát phiên bản 1](content-review-v1.md) và [kết quả kiểm tra vòng hai](content-review-v2.md). Ba đề về *eligible*, *itinerary* và *feedback* đã có thêm ngữ cảnh để phân biệt các lựa chọn. Tổng cộng đã cập nhật 37 lời giải và ví dụ hoặc bản dịch trên bốn thẻ. Mã thẻ, mã câu, thứ tự lựa chọn và đáp án được giữ nguyên.

Mỗi bài có 10 thẻ. Năm từ đầu mỗi bài có một câu luyện A và một câu ôn B cho cùng nghĩa trong hai tình huống khác nhau. Tổng cộng có 100 thẻ, 50 cặp câu và 400 lời giải tiếng Việt cho từng phương án.

| Bài | Chủ đề | Hai từ được soạn thêm từ mục chỉ có từ gốc và thứ hạng |
| --- | --- | --- |
| 01 | Thanh toán và hoàn tiền | reimburse, overdue |
| 02 | Email công việc | notify, promptly |
| 03 | Tuyển dụng | eligible, recruitment |
| 04 | Lịch họp | reschedule, upcoming |
| 05 | Vận chuyển | verify, dispatch |
| 06 | Công tác | itinerary, shortly |
| 07 | Khách sạn | availability, complimentary |
| 08 | Bảo trì văn phòng | faulty, temporarily |
| 09 | Tài chính | payable, annually |
| 10 | Chăm sóc khách hàng | feedback, sincerely |

## Nguồn và thay đổi

Các bài dùng 100 mục theo [kế hoạch 12 tuần](../Ke-hoach-12-tuan.md) từ [bộ từ Anh–Việt phiên bản 1.0.0](../vocabulary-en-vi-tsl12.json). Mỗi thẻ giữ nguyên mã từ, danh sách nguồn và giấy phép [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

- `tsl12` — [TOEIC® Service List 1.2](https://www.newgeneralservicelist.com/toeic-service-list) của Charles Browne và Brent Culligan, dùng cho cả 100 mục.
- `scenewords` — [Scenewords](https://github.com/goodspeed2011/scenewords) của Dictation Trainer, dùng cho 80 mục có bản nháp. Xem [giấy phép nội dung ở phiên bản nguồn](https://github.com/goodspeed2011/scenewords/blob/f3f2bfdbb01a515cb871b0bfd32d09161739d309/CONTENT_LICENSE.md).

Bản thử chọn một nghĩa cho mỗi từ, biên tập lại lời dịch và bổ sung nội dung cho 20 mục trong bảng trên. Mỗi thẻ có cụm từ, ví dụ mới và bản dịch. Các câu hỏi Part 5 và lời giải được soạn độc lập. Khi chia sẻ nội dung chuyển thể, giữ ghi công, mô tả thay đổi và giấy phép CC BY-SA 4.0.

TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.

## Bảng kiểm dành cho người duyệt Anh–Việt

- [ ] Giải riêng từng câu A và B khi chưa xem thẻ, đáp án hay lời giải. Ghi lại phương án đã chọn và dấu hiệu trong câu.
- [ ] Thử cả bốn phương án. Đánh dấu câu có hơn một cách điền hợp lý hoặc có thể đoán chỉ nhờ mạo từ.
- [ ] Đối chiếu từng lời giải với phương án cùng vị trí. Kiểm tra cả lý do chọn đúng và lý do loại ba phương án còn lại.
- [ ] So sánh từng cặp với ví dụ trên thẻ. Cả ba cần cùng nghĩa, cùng từ loại và khác tình huống. Chú ý *invoice* với *receipt*, *refund* với *reimburse*, *folder* theo nghĩa thư mục điện tử và *enclose* trong thư giấy hoặc kiện hàng.
- [ ] Đọc lại bản dịch, cụm từ và câu ví dụ. Đối chiếu mã thẻ, nguồn và giấy phép với tệp gốc.
- [ ] Ghi mã nội dung, phiên bản, tên người duyệt, ngày và quyết định thực tế. Tạm ẩn cặp còn tranh cãi cho đến khi sửa và duyệt lại.

## Bàn giao cho người duyệt

Người phụ trách cần xác nhận người duyệt Anh–Việt độc lập với người biên soạn, thời gian nhận bài và nơi lưu bằng chứng riêng. Chưa có người nhận vai trò này thì giữ cả mười bài ở trạng thái chờ. Kiểm tra `pnpm content:release status releases/v2/duyet.json` theo [quy trình phát hành](release.md); với phiếu trắng, mã thoát 2 là đang chờ.

Thông điệp giao việc có thể dùng nguyên văn, kèm riêng tệp `01-de.md`:

> Nhờ bạn giải độc lập 100 câu A/B trong phiếu này trước khi mở thẻ hoặc tài liệu đối chiếu. Với mỗi mã câu, ghi lựa chọn A–D, dấu hiệu quyết định và điểm còn mơ hồ; giữ cả những câu bạn không chắc. Gửi lại hoặc chốt bản lưu riêng sau khi giải đủ. Khi đó người phụ trách mới giao tệp đối chiếu để bạn rà 100 thẻ, cả bốn phương án và 400 lời giải. Chưa rõ đáp án, nghĩa hoặc quyền sử dụng thì ghi mã nội dung và giữ bài chờ duyệt.

Sau khi người duyệt chốt bản giải, giao `02-doi-chieu.md` và bản sao phiếu quyết định tên riêng. Người duyệt so sánh kết quả độc lập với đáp án, kiểm tra từng mục trong bảng kiểm ở trên và ghi sai khác bằng ID/version. Không sửa ID, băm hay bản trắng gốc. Chỉ điền danh tính thật, thời điểm ISO có múi giờ và `approved` sau khi đã chấp thuận toàn bộ bài. Lưu nhận xét, lựa chọn ban đầu và quyết định ở nơi hạn chế truy cập; không đưa dữ liệu đã điền vào Git, `public/` hoặc bản tải Anki.

Khi đủ quyết định hợp lệ, người phụ trách chọn lại **hai cặp mỗi bài** trên đúng bản dự kiến phát hành, ghi mã A/B và kết quả kiểm cuối. Bước này được lưu riêng với quyết định mở/hoãn, giờ thực và người chịu trách nhiệm theo mục 7 của kế hoạch. Phê duyệt nội dung chưa tự cho phép mở beta.

## Mẫu bằng chứng và kiểm cuối riêng

Sao chép mẫu trống dưới đây vào tệp riêng, chẳng hạn `releases/bang-chung-v2-review.md`, theo cách từ chối ghi đè tệp đã có. Mỗi người duyệt giữ một bản riêng; thay các ô trống bằng bằng chứng thực và để trống phần chưa làm. Điền băm bằng cách chép đúng từ phiếu đang duyệt, không tự tạo hoặc chỉnh băm. Mẫu trong tài liệu này không chứa tên, kết quả hay quyết định thật.

```md
# Bằng chứng duyệt nội dung — riêng tư

Đợt / đường dẫn phiếu quyết định:
Người biên soạn (định danh thực):
Người duyệt (định danh thực, độc lập):
Thời điểm bắt đầu / chốt giải độc lập (ISO có múi giờ):
Đường dẫn riêng đến bản giải 100 câu đã chốt:
Thời điểm nhận tài liệu đối chiếu:

- [ ] Đã chốt lựa chọn và dấu hiệu đủ 100 câu trước khi mở đối chiếu.
- [ ] Đã rà 100 thẻ: nghĩa, từ loại, cụm từ, ví dụ/dịch, nguồn và giấy phép.
- [ ] Đã thử cả bốn phương án của 100 câu; ghi các đáp án còn tranh cãi.
- [ ] Đã đối chiếu 400 lời giải với đúng phương án và đúng nghĩa.
- [ ] Đã rà đủ 50 cặp A/B về nghĩa chung và tình huống mới.

| Bài | Version | SHA-256 từ phiếu | Bằng chứng/ID còn vấn đề | Quyết định thực / thời điểm |
| --- | --- | --- | --- | --- |
| 01 | | | | |
| 02 | | | | |
| 03 | | | | |
| 04 | | | | |
| 05 | | | | |
| 06 | | | | |
| 07 | | | | |
| 08 | | | | |
| 09 | | | | |
| 10 | | | | |

## Vấn đề cần sửa

| ID thẻ/câu | Version | Lựa chọn độc lập và dấu hiệu | Vấn đề / lý do | Xử lý / bằng chứng duyệt lại |
| --- | --- | --- | --- | --- |
| | | | | |

## Kiểm cuối hai cặp mỗi bài trên đúng bản phát hành

Người kiểm / thời điểm thực:
Đường dẫn bản ứng viên / băm bản phát hành sau build:

| Bài | Version và SHA-256 khớp phiếu | Cặp 1 (ID thẻ + ID A/B) | Cặp 2 (ID thẻ + ID A/B) | Kết quả / vấn đề còn mở |
| --- | --- | --- | --- | --- |
| 01 | | | | |
| 02 | | | | |
| 03 | | | | |
| 04 | | | | |
| 05 | | | | |
| 06 | | | | |
| 07 | | | | |
| 08 | | | | |
| 09 | | | | |
| 10 | | | | |

Kết quả lệnh status (mã thoát / vị trí bản ghi, không kèm dữ liệu riêng):
Người quyết định mở hoặc hoãn / thời điểm / lý do:
Bằng chứng các điều kiện khác ở mục 7, gồm Anki nếu mở tải:
Ngày kiểm lại và người phụ trách:
```
