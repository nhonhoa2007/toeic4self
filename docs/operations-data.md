# Phản hồi và số liệu tự nguyện

## Chuẩn bị và kiểm tra

Lệnh chạy ở thư mục gốc. Dùng PostgreSQL từ 15 trở lên và đặt `DATABASE_URL` đúng môi trường. Chỉ cấp quyền chạy CLI, đọc báo cáo và truy cập bản sao cho người phụ trách. Không gửi chuỗi kết nối, nội dung yêu cầu, URL cá nhân hay IP vào nhật ký. Tách tài khoản vận hành khỏi tài khoản web.

- Chạy `pnpm ops migrate` trước khi mở dịch vụ. Migration trong `sql/participation.sql` tạo các bảng và khung nhìn trong schema `participation`, có thể chạy lại. **DB vận hành đã tồn tại cũng phải chạy lại migration khi nhận bản 16/12/2026** để cập nhật cách tính lần B đầu tiên trong `participation.outcomes`; chỉ thay mã web không cập nhật khung nhìn. Với Compose, dùng `scripts/infra-migrate.sh` theo [hướng dẫn vận hành](deployment.md) để chạy bằng image ops mới và cấp lại quyền web. Lệnh không sửa các bảng nguồn hay bản duyệt. Khi cần quay lui, tắt đo và dùng lại phiên bản ứng dụng trước, giữ nguyên schema. Nếu cần sửa cấu trúc sau triển khai, bổ sung migration mới.
- `ANALYTICS_ENABLED=1` và `DATABASE_URL` cho phép bật đo. Máy chủ chỉ ghi sự kiện khi `COHORT=closed` hoặc `COHORT=public`. Mặc định và giá trị lạ đều là `internal`. Dùng nhóm này cho kiểm thử thủ công nội bộ. Các nhóm có chung hộp lỗi nhưng được đánh dấu riêng. Không dùng máy chủ công khai để chạy dữ liệu thử.
- `pnpm test:ops` khởi tạo cụm PostgreSQL tạm qua socket riêng, từ chối TCP và dọn cụm khi kết thúc. Cần có `pg_config`, `initdb`, `pg_ctl`, `psql` và chạy bằng tài khoản thường. Kịch bản chạy migration hai lần, gửi mẫu ba nguồn qua các hàm xử lý HTTP, đối chiếu số đầu, các ngày D7, phiên ngắt 30 phút, B có đoán, B đã gặp trước khi sai A, bản nộp trùng, hạn mức, trạng thái lỗi, xóa và gộp lặp. Chạy thêm `pnpm exec vitest run tests/participation-client.test.ts` để thử từ chối đo, mất mạng và chặn lưu trữ.

## Nhận và xử lý báo lỗi

`POST /api/issues` nhận `requestId` UUID, `type`, `lessonId`, `version` và khi có thì thêm `cardId`, `questionId`. Dùng lại cùng mã khi thử lại. Chọn loại `answer`, `translation`, `explanation`, `typo`, `technical` hoặc `other`. Máy chủ kiểm tra tham chiếu với bài đang phục vụ cho Host đó. Máy chủ trả 409 khi sai phiên bản, 404 khi bài đã ẩn, 400 khi dữ liệu sai và 503 khi không thể nhận. Không nhận nội dung tự do, email, mã trình duyệt hay mã phiên ở đây. Học và gửi báo lỗi độc lập với lựa chọn đo.

Dùng `pnpm ops issues` để xem danh sách theo mức ưu tiên. Lấy `id` của dòng cần xử lý, rồi chạy `pnpm ops issues ID TRẠNG_THÁI [MỨC_ĐỘ]` với giá trị thật. Thay `MỨC_ĐỘ` bằng `blocking` khi chặn học, `normal` khi đã bỏ cờ hoặc bỏ qua đối số này để giữ cờ cũ.

| Trạng thái | Cách dùng |
|---|---|
| `open` | Mới nhận hoặc mở lại để kiểm tra. |
| `confirmed` | Người phụ trách đã đối chiếu đúng phiên bản và xác nhận lỗi. |
| `fixed` | Đã xác minh bản sửa. Vẫn tính vào số lỗi từng được xác nhận. |
| `dismissed` | Đã kiểm tra và loại phản ánh sai hoặc trùng. |

Đối chiếu `open_answer` và `open_blocking` với phiên bản đang phục vụ trước khi mở beta. Khi phát hiện sai đáp án hoặc quyền chưa rõ, báo người phụ trách ẩn bài qua `DISABLED_CARD_IDS`, ngừng phân phối gói thẻ liên quan và chuyển cho người duyệt trong 24 giờ. Cập nhật trạng thái hộp lỗi không thay đổi nội dung hay phê duyệt bài.

## Đồng ý, dừng đo và xóa

Chỉ sau đồng ý, trình duyệt mới tạo UUID ngẫu nhiên, lưu lựa chọn và kênh `?src=community`, `video`, `anki` hoặc `origin` nếu thiếu hay sai. Trình duyệt nhớ các nhóm đã bắt đầu sau khi máy chủ xác nhận để hạn chế đếm lại khi dữ liệu chi tiết hết hạn. Mã phiên làm bài phục vụ cả việc lưu tiến độ cục bộ. Nếu từ chối, các lượt làm không được gửi đến API đo.

`POST /api/events` nhận `LearningEvent` kèm `consent: true`, `browserId`, `source` và có thể có `startedIn` khi bắt đầu. Máy chủ lấy giờ nhận, nhóm, thẻ và biến thể A/B theo nội dung hợp lệ. Chỉ ghi băm SHA-256 của khóa trình duyệt, không lưu IP hoặc User-Agent trong kho này. Loại bot nhận diện được qua User-Agent và bỏ qua khi tắt đo bằng HTTP 204. Chống trùng theo trình duyệt, nhóm, phiên, loại sự kiện, bài, phiên bản, thẻ và câu. Mỗi loại yêu cầu có hạn mức riêng cho toàn dịch vụ mỗi phút gồm 60 báo lỗi, 1.200 sự kiện và 120 yêu cầu xóa. Một trình duyệt tối đa 90 sự kiện trong 60 giây. Giới hạn JSON 2.048 byte. Khi gặp 429 hãy thử lại sau một phút. Hệ thống không tự gửi lại sự kiện học bị mất.

Rút đồng ý dừng các lượt gửi mới, hủy yêu cầu đo đang chờ trong trang và giữ khóa cho thao tác xóa. `DELETE /api/events` chỉ nhận `browserId`, vẫn hoạt động khi tắt đo hoặc ẩn nội dung. Yêu cầu xóa mọi sự kiện chi tiết thuộc khóa đó ở cả hai nhóm. Máy chủ chặn lượt đến muộn trong 10 phút bằng giá trị băm riêng. Nếu chưa nhận được xác nhận, trình duyệt giữ khóa ở trạng thái chờ xóa và chặn bật lại. Thử xóa lại trước khi xóa dữ liệu trang. Khi xóa thành công, lần đồng ý tiếp theo tạo khóa mới. Thao tác này giữ nguyên sổ học, hộp lỗi và số gộp đã chốt.

## Gộp ngày và đọc báo cáo

Chạy `pnpm ops purge` hằng giờ theo mẫu `deploy/crontab.example` để dọn ngay sau nửa đêm theo `Asia/Ho_Chi_Minh`, giám sát mã thoát và chạy lại nếu lỗi. Lệnh giữ ngày hiện tại cùng 29 ngày trước đó. Trong một giao dịch, lệnh khóa ghi bảng sự kiện, gộp ngày cũ trước khi xóa chi tiết và dọn dấu chặn xóa hết hạn. Số gộp chỉ chứa ngày, nhóm, kênh hoặc mã nội dung theo phiên bản và số đếm. Nếu lịch ngừng, dữ liệu chi tiết có thể quá hạn. Sau phục hồi bản sao, rà soát các yêu cầu xóa kể từ mốc sao lưu và chạy lại lệnh dọn trước khi mở dịch vụ.

`pnpm ops report` trả JSON. Dùng `pnpm ops report YYYY-MM-DD YYYY-MM-DD` để chọn khoảng ngày Việt Nam, gồm cả hai đầu. Ngày đầu tính theo lúc bắt đầu hoặc lúc sai A. Các lượt quay lại có thể nằm ngoài khoảng báo cáo. Các mục có ý nghĩa như sau.

| Mục | Cách đọc |
|---|---|
| `channels`, `totals` | Theo ngày và tổng kỳ. `source=null` là tổng của riêng một nhóm. `downloads` và `reported` chỉ đếm sự kiện tự nguyện. Kênh chưa đủ 20 người hoàn tất đã qua ngày D7 chỉ có số đếm, tỷ lệ để trống. |
| `starts`, `completions` | Lần mở câu A đầu của trình duyệt trong nhóm. Tính hoàn tất khi nộp đủ 5 câu A khác nhau và mở lời giải trong cùng phiên, bài và phiên bản trước khi ngắt hoạt động 30 phút. Không dùng riêng nút tải hay sự kiện hoàn tất để kết luận. |
| `returned_d7 / eligible_d7` | Trong số đã hoàn tất và qua hết ngày thứ 7, đếm người trả lời A hoặc B đúng ngày lịch đó. Cần ít nhất 50 người đủ thời gian trước khi đánh giá mục tiêu. |
| `tried_b / missed_pairs`, `reused_b / tried_b` | Xét lần đầu sai A trên thẻ cùng phiên bản còn quan sát được, khi qua hết ngày thứ 7. Chọn lần trả lời B đầu tiên còn trong dữ liệu của cùng trình duyệt, nhóm, bài, phiên bản và thẻ; chỉ tính nếu B đó thuộc ngày 1–7 sau lần sai A. Nếu đã gặp B trước lần sai A, trả lời B lại không được tính là thử ngữ cảnh mới. Tái sử dụng thành công khi lần B đủ điều kiện đúng và không đoán. |
| `recent_pairs` | Số cặp đã thử B và trình duyệt riêng biệt trong phần kỳ báo cáo thuộc 30 ngày gần nhất để kiểm tra mốc 50 cặp từ 20 người. Không cộng số người từng ngày để suy ra người riêng biệt sau khi gộp. |
| `questions`, `top_wrong` | Theo câu và biến thể. Năm câu có nhiều lượt sai nhất từng nhóm. `wrong` đếm sai, `guessed_right` đếm đoán đúng. |
| `quality`, `versions` | Theo ngày nhận lỗi và tổng kỳ cho từng phiên bản bài. `confirmed_per_1000` lấy số báo lỗi xác nhận nhân 1.000 chia lượt trả lời tự nguyện A và B, để trống khi không có mẫu số. `open_blocking` và `open_answer` chỉ đếm lỗi còn mở hoặc đã xác nhận chưa sửa. |

Số liệu có thể thiếu do từ chối đo, mất mạng, chặn lưu trữ hoặc xóa sớm. Đổi máy, xóa mã hoặc xóa lịch sử cục bộ có thể làm một người được đếm lại. Dữ liệu đúng sai và đoán do trình duyệt gửi. Hộp lỗi nhận cả người không đo nên chỉ số chất lượng mang tính theo dõi. Không xếp hạng kênh khi thiếu mẫu.
