# Biên bản kiểm tra ngày 15/12/2026

**Giữ bản thử nội bộ.** Bản ứng dụng 0.1.0 đã qua diễn tập cục bộ. Cả 10 bài v2 còn chờ duyệt độc lập. Chưa có quyết định mở beta.

## Kết quả trên bản tích hợp

Chạy trên bản sao sạch với Node 24.24.0, pnpm 10.33.2 và lockfile của dự án. Xem [các lệnh kiểm tra](deployment.md#kiểm-tra-trước-khi-bàn-giao). Chưa chạy GitHub Actions trên máy chủ GitHub.

| Phạm vi | Kết quả |
| --- | --- |
| Mã nguồn | ESLint, TypeScript, 47/47 ca Vitest và Next.js production build đạt. |
| Trình duyệt | 28/28 ca Playwright đạt. Đã kiểm tra bàn phím, đổi ngày, nộp ở hai tab, xóa tiến độ và màn hình nhỏ mô phỏng. |
| PostgreSQL | Nhập lại vẫn có 1.250 mục, 100 thẻ, 50 từ trọng tâm. Đã thử hoàn tác, gộp ngày, giới hạn, rút đồng ý và xóa dữ liệu. |
| Phát hành thử | Docker chạy 10 bài TEST, 10 ảnh, 100 thẻ TSV. Chromium 360 px hoàn tất 5 câu. Sau khi xóa 9 sự kiện, báo lỗi độc lập vẫn còn. |
| HTTPS | Nginx phục vụ trang 01 qua loopback với chứng chỉ tạm cho nhonhoadev.id.vn. Không thay đổi DNS. |
| Tải trực tiếp trên web thử | 20/20 phiên, 100/100 lượt chấm, 0 lỗi máy chủ trên 140 yêu cầu, p95 chấm 64,05 ms. Chưa đo qua Internet. |
| Phục hồi | Đối chiếu 5 bảng của bản sao nhỏ có 3 báo lỗi thử trong 6 giây. Đã chặn bản sao sai mã băm. |

## Việc cần làm trước khi mở

1. Hoàn tất [phiếu duyệt](release.md) cho 10 bài v2, kiểm tra quyền và kiểm lại 2 cặp mỗi bài. Đóng gói, xác minh mã băm và lưu hồ sơ riêng. Giữ bản TEST ngoài kho phát hành thật.
2. Xác nhận máy chủ, email hỗ trợ và người trực. Cài đặt theo [hướng dẫn vận hành](deployment.md), chạy lại migration để cập nhật cách tính hoàn tất. Kiểm tra TLS thật, cảnh báo, trần chi phí, sao lưu ngoài máy và phục hồi. Giới hạn truy cập trong thời gian thử kín.
3. Thử trên điện thoại thật. Trong 10 người đầu, cần ít nhất 6 người hoàn tất và mở lời giải, ít nhất 3 người tạo lịch rồi quay lại làm B. Dữ liệu mô phỏng trong bài kiểm tra PostgreSQL không được tính. Giữ Anki tắt đến khi [thử trên Anki Desktop](anki.md) với bộ thẻ đã duyệt.
4. Đối chiếu [mục 7 của kế hoạch](../Ke-hoach-12-tuan.md#7-quyết-định-mở-beta-và-vận-hành) và ghi lại quyết định, phiên bản, người phụ trách, thời điểm mở hoặc ngày đánh giá lại.
