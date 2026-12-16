# Trạng thái beta và bàn giao · 16/12/2026

**Đang thử nội bộ, chưa được phép mở beta.** Ứng dụng đã có mã cho phạm vi 10 bài, 100 thẻ và 50 cặp Part 5. Cả 10 bài v2 vẫn chờ người duyệt Anh–Việt độc lập; tải Anki giữ `ANKI_ENABLED=0`. [Biên bản kỹ thuật](kiem-tra-phat-hanh.md) ghi lệnh đã chạy và giới hạn của bằng chứng.

**Tích hợp đợt 2 đã hoàn tất ngày 16/12/2026:** lint, typecheck, **92/92 ca Vitest trong 12 tệp**, build trên host và diễn tập phát hành cuối đều đạt. [Ba engine desktop](browser-compatibility.md) đạt **111/111 ca**, 37 ca mỗi Chromium/Firefox/WebKit; analytics được mô phỏng và hành trình dùng nháp loopback, chưa thay thiết bị thật. [Anki native 26.11](anki-validation.md) đạt **12 nhóm kiểm tra**, giữ 100 ghi chú/thẻ và scheduling/revlog sau nhập lại/cập nhật; chưa thay nghiệm thu Qt với bộ thật đã duyệt. Diễn tập TEST đóng gói mới nhất dùng PostgreSQL riêng đạt **20/20 phiên, 100/100 lượt chấm, 0 lỗi máy chủ/140 yêu cầu, p95 67,76 ms**. Bằng chứng DB/operations/restore của đợt trước trong cùng ngày được giữ riêng trong biên bản, không tính là vừa chạy lại.

Lịch 21/12/2026–14/03/2027 trong [kế hoạch](../Ke-hoach-12-tuan.md) là lịch dự kiến. Ngày 22/02/2027 là mốc mở có điều kiện, chưa phải cam kết hoặc kết quả đã đạt. Bảng này theo dõi đúng 23 việc của kế hoạch; không thay số liệu thử bằng kết quả từ người học thật.

| Việc | Đã có trong kho mã / việc còn thiếu để nghiệm thu |
| --- | --- |
| 01 · Tìm hiểu người học | Chờ 5 phỏng vấn thật và bằng chứng cho giả thuyết ôn lỗi. |
| 02 · Nguồn và nhập dữ liệu | Có nguồn có phiên bản, xem trước, nhập 1.250 mục, chọn 100 ID; nhập lại và hoàn tác đã thử. Xác minh quyền và hồ sơ duyệt vẫn thuộc người phụ trách. |
| 03 · Hai bài đầu | Có bản nháp v2 bài 01–02; chờ duyệt độc lập, 3 người thử thật và đo giờ biên tập. |
| 04 · Nền tảng | Có Next.js, lockfile, CI, Docker và hướng dẫn dựng máy; clean install, lint/typecheck, 92 ca unit, build và release drill cuối đã đạt. Chưa có bằng chứng chạy CI trên GitHub. |
| 05 · Tuyển dụng, lịch họp | Có nháp v2 bài 03–04; chưa có quyết định duyệt. |
| 06 · Khách học trên điện thoại | Có luồng 5 câu A, lời giải, báo lỗi, thông báo lưu trên máy và lối sang bài tiếp theo khi đúng hết; Chromium/Firefox/WebKit ở 360/1.440 px đã đạt, chờ điện thoại thật. |
| 07 · Giao hàng, công tác | Có nháp v2 bài 05–06; chưa có quyết định duyệt. |
| 08 · Sổ lỗi và lịch ôn | Có IndexedDB, lịch ngày Việt Nam, B có mã hẹn, ưu tiên B chưa trả lời, đối chiếu A/B sau chấm B và cập nhật tiến độ giữa các tab. Các ca kỹ thuật đã đạt; cần xác nhận với người học thật. |
| 09 · Khách sạn, bảo trì | Có nháp v2 bài 07–08 và cơ chế ẩn bài chứa thẻ lỗi; chưa có quyết định duyệt. |
| 10 · Số liệu và phản hồi | Có đồng ý/từ chối/xóa và đồng ý lại giữa các tab, chống trùng, D7, gộp 30 ngày, hộp lỗi và JSON giới hạn 2.048 byte/cùng nguồn. Đã thử dữ liệu tổng hợp; SQL sửa cách chọn B đầu tiên, cần migrate lại DB đã tồn tại. |
| 11 · Kho beta | Có 100 thẻ và 50 cặp nháp v2; bộ giải/đối chiếu v2 khớp ứng viên và giữ nguyên byte; status chỉ đọc báo 10 pending, 0 bài có phê duyệt độc lập. |
| 12 · Thử kín 10–20 người | Chờ tuyển người tự nguyện, 10 lượt bắt đầu thật và ít nhất 6/10 người đầu hoàn tất, mở lời giải. |
| 13 · Sửa vướng phiên đầu | Đã sửa đối chiếu A/B, thứ tự B, hai tab, đồng ý đo lại và phản hồi tải A về muộn khi chuyển sang ôn; hồi quy qua ba engine. Chờ quan sát thực tế, thử lại với 3 người và 3 người quay lại B. |
| 14 · Anki | Native importer/scheduler/backend render đạt 12 nhóm trên collection TEST: 100 ghi chú/thẻ, nhập lại/cập nhật giữ lịch sử. Chờ [nghiệm thu Desktop tương tác](anki-validation.md#mẫu-nghiệm-thu-tương-tác-còn-chờ) với bộ đã duyệt; tải vẫn tắt. |
| 15 · Chia sẻ | Có 10 trang, ảnh xem trước, gắn nguồn và [mẫu bài](share.md); chưa đăng, chờ duyệt và thử liên kết trên điện thoại thật. |
| 16 · Phát hành, phục hồi | Diễn tập cuối TEST/HTTPS loopback/DB và tải đạt; phục hồi 5 bảng có dữ liệu đã so số dòng, băm và quyền ghi. Chờ máy chủ đích, người trực, TLS thật, cảnh báo và phục hồi từ bản sao ngoài máy. |
| 17 · Chốt phát hành | Có CLI status chỉ đọc (0 đủ/2 chờ/1 lỗi), đóng gói, xác minh và [mẫu bằng chứng riêng](content.md#mẫu-bằng-chứng-và-kiểm-cuối-riêng); chờ người duyệt 10 bài, kiểm lại 2 cặp/bài và quyết định thật. |
| 18 · Mở theo kênh | Chưa triển khai hoặc công bố. Phụ thuộc đầy đủ điều kiện mục 7. |
| 19 · Theo dõi 72 giờ | Chờ mở được phép; chưa có hoạt động vận hành thật để đánh giá. |
| 20 · Đánh giá D7 | Công thức đã qua kiểm thử tổng hợp, kể cả B đã gặp không được tính lại sau A sai về sau; chờ tối thiểu 50 người thật đủ ngày theo dõi. |
| 21 · Thử cải tiến | Chờ phát hiện nút thắt từ nhóm thật và chốt phép đo. |
| 22 · Chọn vòng tiếp theo | Chờ dữ liệu D7, chất lượng, giờ công và chi phí thực. |
| 23 · Bàn giao tháng tới | Có tài liệu kỹ thuật hiện tại; chờ quyết định sản phẩm và kế hoạch 4 tuần dựa trên dữ liệu thật. |

## Đường đi tiếp theo

Các câu hỏi về **người duyệt/lịch duyệt, nhóm học tự nguyện và lịch thiết bị thật, máy chủ/người trực, hộp thư hỗ trợ** vẫn chưa có câu trả lời. Đây là đầu vào còn thiếu để tiếp tục phần thực tế, không phải lỗi nguồn đang chặn các kiểm tra kỹ thuật.

1. Xác nhận người duyệt rồi dùng [thông điệp bàn giao](content.md#bàn-giao-cho-người-duyệt) với riêng `releases/v2/01-de.md`. Chỉ giao đối chiếu sau khi chốt 100 lựa chọn. Lưu [bằng chứng/kiểm cuối](content.md#mẫu-bằng-chứng-và-kiểm-cuối-riêng) riêng, giữ phiếu trắng gốc và chạy `pnpm content:release status` trên bản sao quyết định thật theo [quy trình](release.md#1-tạo-phiếu-cho-đúng-bản).
2. Khi có bộ đã duyệt, hoàn thành [mẫu nghiệm thu Desktop](anki-validation.md#mẫu-nghiệm-thu-tương-tác-còn-chờ) trên hồ sơ thử mới. Native TEST đã đạt nhưng không thay kết quả tương tác; tiếp tục giữ `ANKI_ENABLED=0` đến khi được phép mở tải.
3. Khi có nhóm học và thiết bị, thực hiện các phiên tự nguyện và mốc học thật của [mục 7](../Ke-hoach-12-tuan.md#7-quyết-định-mở-beta-và-vận-hành), không dùng số liệu TEST thay người thật.
4. Khi có máy chủ/người trực/hộp thư, làm theo [vận hành](deployment.md#chuẩn-bị-máy-vận-hành). DB hiện có phải sao lưu rồi chạy lại `pnpm ops migrate` bằng mã mới; với Compose dùng `scripts/infra-migrate.sh` cùng image ops mới để cập nhật khung nhìn và quyền web. Chưa chạy các bước này trên dịch vụ thật. Ghi người quyết định, phiên bản và giờ mở hoặc ngày kiểm lại sau nghiệm thu tại môi trường đích.
