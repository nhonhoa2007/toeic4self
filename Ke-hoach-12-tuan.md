# Kế hoạch 12 tuần cho website luyện từ vựng TOEIC® Anh–Việt

**Bản 1.0 · Đề xuất ngày 14/12/2026 · Lịch minh họa từ 21/12/2026 đến 14/03/2027 · Giờ Việt Nam**

> **Mục tiêu đầu tiên** — Sau 5 câu luyện, người học hiểu một lỗi cụ thể và có thể thử lại cùng kiến thức trong một câu mới vào hôm sau. Đo xem người học có quay lại và làm được câu đó hay không.

**Khuyến nghị** — Thử hai bài trong tuần đầu. Chỉ mở rộng lên 10 bài khi người học hiểu lời giải và nhóm biên soạn cho thấy khối lượng công việc khả thi. Mở beta công khai ngày 22/02/2027 nếu đạt các điều kiện tại mục 7. Sau hai tuần, quyết định nên mở rộng nội dung hay sửa trải nghiệm.

Đây là kế hoạch để ra mắt website công khai. Việc mở mã nguồn ứng dụng, thu phí và đăng lên nền tảng bên ngoài là ba quyết định riêng. Các con số về người học, giờ công, chi phí và chỉ số dưới đây là giả định để thử. Chưa có dữ liệu sử dụng thật. [Trạng thái 23 việc và điều kiện bàn giao](./docs/tien-do-12-tuan.md) cập nhật ngày 16/12/2026; danh sách 100 từ ở mục 3 bên dưới.

## 1. Bắt đầu từ một tình huống người học hay gặp

Giả thuyết ban đầu là người Việt tự ôn Listening & Reading khoảng 450–650 điểm thường nhớ đáp án sau khi chữa nhưng còn nhầm khi bối cảnh thay đổi. Tuần đầu mời 5 người kể một lần gần đây họ gặp tình huống này. Đừng hỏi chung chung liệu họ có thích ứng dụng hay không.

**Một phiên mẫu trong bài Thanh toán và hoàn tiền**

1. Mở liên kết trên điện thoại và làm miễn phí 5 câu điền khuyết theo dạng Part 5. Mỗi câu có thể đánh dấu “Mình đoán”. Không cần tạo tài khoản.
2. Câu A thử ý nghĩa của chứng từ. *The cashier handed me a printed ___ as proof that I had paid for the jacket.* Các lựa chọn là **receipt**, invoice, coupon, estimate.
3. Nếu chọn *invoice*, giải thích bằng tiếng Việt rằng *invoice* thường ghi khoản phải trả, còn *receipt* xác nhận đã thanh toán. Dấu hiệu trong câu là *as proof that I had paid*. Lưu đúng nghĩa cần ôn, kể cả khi đoán đúng.
4. Màn hình kết quả hiển thị số đúng, các lỗi và ngày ôn. Ngày kế tiếp, câu B hỏi *To get reimbursed for the taxi ride, please attach the ___ the driver gave you after payment.* Các lựa chọn là schedule, route, **receipt**, reservation. Chấm trước khi hiện gợi ý.
5. Sau khi nộp câu B, cho xem lại cặp câu, tiếp tục với bài khác hoặc tải bộ thẻ. Nếu không có lỗi, đề xuất bài mới và để mục ôn trống. Không tự tạo lỗi giả.

Hai câu trên là ví dụ biên soạn, vẫn cần duyệt. Khi ôn, ưu tiên câu B chưa thấy. Nếu đúng chắc chắn, ôn lại sau 3 ngày, rồi 7 ngày. Nếu sai hoặc đoán, trở về mốc 1 ngày. Sau lần ôn thành công ở mốc 7 ngày, chuyển vào mục đã học. Một lượt sau đó vẫn có thể đưa từ về lịch ôn. Chỉ lần thử B đầu tiên đủ điều kiện đo khả năng dùng từ trong câu mới.

## 2. Phạm vi bản beta

| Có ở bản đầu | Để sau khi có bằng chứng |
|---|---|
| 10 bài, mỗi bài 10 thẻ Anh–Việt. Trong đó 5 từ trọng tâm có 5 câu A và 5 câu B. Tổng 100 thẻ, 50 cặp, 100 câu tự soạn. | Mở rộng đủ 1.250 từ, luyện đủ 7 Part, xếp hạng hoặc quy đổi điểm thi. |
| Web ưu tiên điện thoại, lời giải theo phương án, sổ lỗi, lịch ôn trên máy, báo lỗi, chia sẻ bài, tải TSV cho Anki. | Tài khoản, đồng bộ thiết bị, nhập deck cá nhân, xuất APKG đa phương tiện, FSRS, trợ giảng AI và thanh toán. |
| Trang nguồn, hướng dẫn Anki, trang riêng tư và liên hệ. Thử 3 kênh đưa người học vào từng bài. | Đăng deck lên AnkiWeb sau khi kiểm tra lại quyền và quy định chia sẻ. Quảng cáo trả phí chờ dữ liệu quay lại. |

**Điều chỉnh so với [đề cương cũ](./PRODUCT-BRIEF.md).** Tập trung vào từ vựng và Part 5 để thử vòng học trong 12 tuần. Part 2 cần kịch bản, bản thu, transcript, kiểm tra âm thanh và quyền riêng. Chuyển phần này sang đợt thử tiếp theo. Khách học trên một trình duyệt. Xóa dữ liệu trình duyệt hoặc đổi máy có thể làm mất sổ lỗi. Thông báo giới hạn này trước khi lưu và cung cấp nút xóa.

## 3. Từ dữ liệu đang có đến 10 bài cụ thể

Đã kiểm tra [JSON 1.250 từ](./vocabulary-en-vi-tsl12.json). Trong đó 600 bản nháp có nghĩa, từ loại và ví dụ, 650 mục mới có từ gốc và thứ hạng. Bản JSON chưa chứa IPA, ảnh và âm thanh. Trong 600 bản nháp có 478 danh từ, 66 động từ, 49 tính từ và 7 trạng từ. [Bộ mẫu câu hỏi](./toeic-starter.json) chỉ có 4 câu Part 5 và 2 câu Part 7. Dùng chúng thử nhập dữ liệu, chưa tính vào 100 câu mới.

Chọn đúng 100 ID riêng biệt trong JSON. Mỗi bài lấy 8 mục chờ duyệt và 2 mục phải viết thêm để bổ sung cách dùng. Tổng cộng **80 mục cần rà soát, 20 mục cần viết, 0 mục tự động được xuất bản**. Cột trọng tâm chỉ 5 từ có cặp A/B. Năm từ còn lại được học qua thẻ và ví dụ. Trước khi mở rộng cần bổ sung động từ, tính từ và trạng từ.

| Bài | Năm từ trọng tâm | Năm từ bổ trợ |
| --- | --- | --- |
| 01 · Thanh toán và hoàn tiền | invoice, receipt, refund, reimburse, overdue | clerk, warranty, coupon, merchandise, cashier |
| 02 · Email công việc | deadline, enclose, download, notify, promptly | memo, caller, folder, calendar, paperwork |
| 03 · Tuyển dụng | applicant, supervisor, supervise, eligible, recruitment | résumé, recruiter, trainee, certificate, intern |
| 04 · Lịch họp | attendee, venue, postpone, reschedule, upcoming | workshop, seminar, presenter, microphone, projector |
| 05 · Vận chuyển | shipment, recipient, defective, verify, dispatch | goods, inventory, warehouse, inspection, courier |
| 06 · Công tác | depart, luggage, upgrade, itinerary, shortly | airport, fare, destination, passport, traveler |
| 07 · Khách sạn | reservation, shuttle, convenient, availability, complimentary | lobby, suite, attendant, overnight, reception |
| 08 · Bảo trì văn phòng | inspect, replacement, electrical, faulty, temporarily | technician, renovate, installation, contractor, machinery |
| 09 · Tài chính | audit, transaction, withdrawal, payable, annually | accountant, banker, calculator, teller, auditor |
| 10 · Chăm sóc khách hàng | client, publish, polite, feedback, sincerely | brochure, salesperson, showroom, vendor, browse |

Danh sách chọn lọc và ghép nhóm từ [TSL 1.2 của Charles Browne và Brent Culligan](https://www.newgeneralservicelist.com/toeic-service-list) và [Scenewords của Dictation Trainer](https://github.com/goodspeed2011/scenewords) theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

**Một thẻ đạt yêu cầu** khi có ID giữ nguyên, từ và từ loại đúng nghĩa đang dùng, nghĩa Việt tự nhiên, cụm từ thường đi cùng, ví dụ tiếng Anh, dịch ví dụ, tên nguồn, quyền sử dụng, phiên bản và người duyệt. Với từ nhiều nghĩa, tách nghĩa theo ngữ cảnh. Tránh nhập nhầm *résumé* và *resume* khi chuẩn hóa tìm kiếm.

**Một cặp đạt yêu cầu** khi cùng kiểm tra một nghĩa, mỗi câu có một đáp án đúng và ba lựa chọn nhiễu hợp lý. Câu B dùng tình huống mới. Người duyệt giải độc lập trước khi xem đáp án, kiểm tra lý do loại từng phương án. Cặp có tranh cãi được tạm ẩn và thay bằng phiên bản mới. Lưu quyết định duyệt, ngày và phiên bản.

**Kỷ luật kiểm duyệt** — Mỗi tuần 1–5 hoàn thành hai bài, tức 20 thẻ và 20 câu. Đo thời gian ở tuần 1 trên hai bài thật. Nếu sau một lần sửa mà mỗi tuần vẫn vượt 8 giờ biên soạn hoặc 4 giờ duyệt, giảm xuống 5 bài đầu, 50 thẻ, 25 cặp, 50 câu. Khi đó điều chỉnh mọi chỉ tiêu về số lượng, cả bản Anki và bài kiểm tra. Giữ nguyên tiêu chuẩn chất lượng. Nếu chưa có người duyệt, duy trì bản thử kín và tìm cộng tác viên.

## 4. Nhân lực, chi phí và lịch

Một người phụ trách sản phẩm, lập trình, soạn bản đầu và ra mắt, tối đa 18 giờ/tuần. Một người khác đủ năng lực Anh–Việt duyệt nội dung, tối đa 4 giờ/tuần. Xác nhận lịch người duyệt trước buổi thử bài đầu ở tuần 1. Chưa có người nhận vai trò này. Người phụ trách làm các việc cùng tuần theo thứ tự phụ thuộc. Người duyệt có thể làm song song ngay khi nhận từng lô. Tuần 7–8 chủ động giảm tải và dành thời gian sửa lỗi. Nếu việc duyệt chậm, tạm gác Anki để dành thời gian đó cho nội dung.

| Tuần | Thời gian | Kết quả chính | Mã việc | Giờ phụ trách | Giờ duyệt |
| --- | --- | --- | --- | --- | --- |
| 1 | 21/12–27/12 | Kiểm chứng nhu cầu | 01, 02, 03 | 16 | 4 |
| 2 | 28/12–03/01 | Dựng nền tảng | 04, 05 | 17 | 4 |
| 3 | 04/01–10/01 | Làm bài trên điện thoại | 06, 07 | 17 | 4 |
| 4 | 11/01–17/01 | Ôn lại câu sai | 08, 09 | 17 | 4 |
| 5 | 18/01–24/01 | Chốt 100 thẻ | 10, 11 | 16 | 4 |
| 6 | 25/01–31/01 | Thử kín | 12, 13 | 15 | 4 |
| 7 | 01/02–07/02 | Xuất thẻ Anki | 14 | 7 | 1 |
| 8 | 08/02–14/02 | Thử liên kết chia sẻ | 15 | 7 | 1 |
| 9 | 15/02–21/02 | Duyệt phát hành | 16, 17 | 16 | 4 |
| 10 | 22/02–28/02 | Mở beta công khai | 18, 19 | 16 | 3 |
| 11 | 01/03–07/03 | Đo lượt quay lại | 20, 21 | 14 | 3 |
| 12 | 08/03–14/03 | Chọn hướng tiếp theo | 22, 23 | 11 | 3 |

**Tổng dự kiến** — 169 giờ phụ trách và 39 giờ duyệt trên 12 tuần. So với 216 và 48 giờ khả dụng, còn 47 và 9 giờ dự phòng, phân bố không đều. Tuần 1–6 đã kín giờ duyệt nên phải giảm khối lượng hoặc dời mốc nếu thiếu người. Với 10 giờ phụ trách/tuần, riêng tổng việc đã cần ít nhất 17 tuần trước khi tính các khoảng chờ. Nếu đổi ngày bắt đầu, giữ đủ 7 ngày quan sát cho mỗi nhóm.

**Ví dụ dự trù bằng VND** — Dành tối đa 500.000 đồng/tháng cho hosting, cơ sở dữ liệu và theo dõi trong 3 tháng, 500.000 đồng cho tên miền và 1.000.000 đồng hỗ trợ người học thử. Tổng trần nội bộ 3.000.000 đồng trước công lao động. Nếu trả người duyệt 150.000 đồng/giờ, thêm 5.850.000 đồng, thành 8.850.000 đồng. Giá trị giờ của người phụ trách tính riêng bằng 169 nhân đơn giá. Đây là giả định ngân sách, chưa có báo giá hay giao dịch. Đặt cảnh báo khi dùng 70% và 90% trần tháng, tránh dịch vụ AI tính phí lúc học.

## 5. Dữ liệu, triển khai và Anki

**Kiến trúc đã triển khai trong bản thử nội bộ** — Next.js/TypeScript có giao diện và API trong cùng dự án; PostgreSQL chứa kho từ biên tập riêng và schema phản hồi, sự kiện tự nguyện. Phần học đọc tệp nội dung có phiên bản ở máy chủ, tiến độ khách lưu trên trình duyệt. Biên tập qua tệp và lệnh nhập nội bộ. Đã có mã ứng dụng, Docker và diễn tập cục bộ; xem [biên bản kiểm tra](./docs/kiem-tra-phat-hanh.md) và [hướng dẫn vận hành](./docs/deployment.md). Chọn nhà cung cấp và xác nhận giá vẫn là việc cần làm trước triển khai.

| Thành phần cần có | Quy tắc để kiểm thử |
|---|---|
| Nguồn, mục từ, nghĩa, bản sửa và người duyệt | Gắn ID gốc, phiên bản, đường dẫn, giấy phép và yêu cầu ghi công. Nhập theo ID. Tệp nguồn mới không ghi đè bản sửa đã duyệt. |
| Bài, cặp câu, lựa chọn, lời giải, đợt phát hành | Mỗi bản phát hành tham chiếu đúng phiên bản. Một cặp đủ A và B mới được đưa vào. Có thể tắt cặp lỗi và phục hồi bản trước. |
| Lượt làm, lý do sai và ngày ôn trên máy | Mỗi lần nộp có mã để tránh ghi hai lần. Mỗi nghĩa có một lịch hoạt động. Bản sửa không làm thay đổi điểm đã chấm. |
| Báo lỗi và số liệu tự nguyện | Báo lỗi gồm ID nội dung, phiên bản, loại lỗi. Tách thông tin liên hệ tự nguyện. Chỉ người phụ trách mới đọc báo cáo. |

**Đường đi của dữ liệu** — Nhập ở chế độ xem trước → từ chối bản ghi thiếu ID hoặc quyền → bổ sung nội dung → người thứ hai duyệt → đóng bản phát hành → tạo trang web và TSV từ cùng phiên bản → theo dõi phản hồi. Phần luyện chỉ trả về đề và lựa chọn trước khi nộp. Sau khi nộp, máy chủ trả kết quả và lời giải. Dữ liệu thô và lịch sử học cá nhân không đi vào gói phát hành.

**Bản tải cho Anki** — TSV UTF-8, một dòng cho mỗi ghi chú. Dùng loại ghi chú riêng với trường đầu là ID ổn định, tiếp theo là từ, từ loại, nghĩa Việt, cụm từ, ví dụ, dịch ví dụ, nguồn và phiên bản. Mặt trước hiển thị từ, ẩn ID. Hướng dẫn rõ cách chọn tab, ánh xạ trường và cập nhật ghi chú hiện có. Nhập lại phải giữ số lượng, cập nhật đúng một thẻ sửa và giữ tiến độ ôn thử. Kiểm tra trực tiếp trên Anki Desktop trước khi đăng. Xem [tài liệu nhập tệp văn bản](https://docs.ankiweb.net/importing/text-files.html).

**Nguồn và quyền sử dụng** — Lấy từ [TSL 1.2 của Charles Browne và Brent Culligan](https://www.newgeneralservicelist.com/toeic-service-list) và phần nội dung phù hợp của [Scenewords do Dictation Trainer thực hiện](https://github.com/goodspeed2011/scenewords/blob/main/CONTENT_LICENSE.md). Hiển thị ghi công, liên kết, thay đổi và giấy phép [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) trên web và trong bản tải. Giữ giấy phép tương ứng cho nội dung chuyển thể khi phân phối. Kiểm tra quyền riêng cho từng tài sản mới. [Điều khoản AnkiWeb](https://ankiweb.net/account/terms) là căn cứ để chỉ đưa deck bên thứ ba vào kho chung khi có quyền rõ ràng.

Dùng thương hiệu riêng, xem lại [hướng dẫn nhãn hiệu ETS](https://www.ets.org/legal/trademarks.html) trước khi chốt tên, tên miền và trang công khai. Viết câu hỏi độc lập, dẫn link đề mẫu khi cần. [ETS nêu rõ giới hạn sao chép tài liệu trên website công khai](https://www.ets.org/legal/permissions/how-to-request.html). Trước khi mở, rà soát điều khoản, thông báo dữ liệu và quy định áp dụng tại thị trường phục vụ.

## 6. Thu hút người học và đo tỷ lệ quay lại

**Tuần 1–6** — Mời 5 người phỏng vấn rồi 10–20 người thử kín qua lớp học, bạn bè hoặc cộng đồng đồng ý tham gia. Cần có cả người bỏ dở để hiểu lý do. Mỗi bài có một trang công khai giải thích một nhầm lẫn cụ thể, ví dụ *invoice* và *receipt*. Đường dẫn luôn đưa thẳng tới bài có thể học ngay. Chỉ công bố sau khi duyệt.

| Kênh thử từ tuần 10 | Nội dung và lối vào | Cách đo |
|---|---|---|
| Cộng đồng học tiếng Anh | Hai bài ngắn có đáp án giải thích, đăng ở nơi cho phép. Một bài về mua hàng, một bài về đổi lịch họp. | Link có mã cộng đồng và bài. Đếm người bắt đầu, học xong và quay lại. |
| Video ngắn | Ba video từ 20–40 giây về chứng từ, hành lý và bữa sáng khách sạn. Nêu lỗi, cho ví dụ, mời làm 5 câu khác. | Một mã riêng cho từng video. Không sử dụng trước câu B trong video. |
| Người dùng Anki, khi gói thẻ được duyệt | Trang tải 100 thẻ và tệp hướng dẫn. Bên cạnh có liên kết tự nguyện để thử bài luyện theo tình huống. | Đếm lượt tải riêng và số người vào bài từ link hướng dẫn. Không nhúng mã theo dõi trong thẻ. |

Theo dõi thêm tìm kiếm tự nhiên qua 10 trang có nội dung thực. Kiểm tra sau 4–8 tuần rồi mới quyết định tăng số trang. Không đăng hàng loạt 1.250 trang mỏng. Dùng nút chia sẻ thử thách chung, không gắn sẵn điểm cá nhân. Ví dụ lời mời “Bạn sẽ dùng invoice hay receipt sau khi trả tiền? Thử 5 câu công sở và xem lời giải bằng tiếng Việt.”

**Đo lường** — Dùng mã trình duyệt ngẫu nhiên do ứng dụng tạo khi người dùng đồng ý. Không yêu cầu tên thật. Mỗi sự kiện có thời điểm, mã phiên, phiên bản bài và kênh đầu tiên. Khi cần mới có mã cặp, A/B, đúng/sai và đánh dấu đoán. Không ghi nội dung tự do vào phân tích. Loại lượt nội bộ, bot đã biết và nộp trùng. Tách thử kín với công khai. Tạm giữ sự kiện chi tiết 30 ngày rồi chỉ giữ số gộp, hỗ trợ xóa sớm. Thông báo phạm vi đo và sai lệch do đổi thiết bị hoặc từ chối.

| Chỉ số | Cách tính | Mục tiêu thử |
|---|---|---|
| Bắt đầu | Số trình duyệt đồng ý đo có phiên đầu thực sự mở câu A, tính một lần mỗi trình duyệt. | 100 lượt bắt đầu công khai trong tuần 10, mục tiêu thử kênh. |
| Hoàn tất lần đầu | Số đã nộp đủ 5 câu và mở ít nhất 1 lời giải trong phiên đầu chia số bắt đầu. Kết thúc phiên sau 30 phút không hoạt động. | Từ 60%. |
| Quay lại D7 | Số đã hoàn tất lần đầu và trả lời ít nhất 1 câu đúng ngày lịch thứ 7 sau ngày đầu, chia số hoàn tất đã qua hết ngày đó. Dùng ngày Việt Nam. | Từ 20%, tối thiểu 50 người đủ thời gian theo dõi. |
| Dùng lại được từ | Số cặp có A sai, B lần đầu đúng và không đoán trong ngày 1–7 chia số cặp A sai thực sự đã thử B lần đầu trong cùng cửa sổ. Chỉ tính lứa đã đủ 7 ngày. | Mốc thăm dò 60% sau 50 cặp từ ít nhất 20 người. Báo thêm tỷ lệ cặp A sai đã thử B. |
| Chất lượng | Báo lỗi xác nhận theo từng phiên bản trên 1.000 lượt trả lời. Theo dõi riêng số lỗi chặn học còn mở. | 0 lỗi chặn học hoặc sai đáp án còn mở trên nội dung đang phục vụ. |

**Sự kiện đề xuất** — `lesson_started`, `answer_submitted`, `explanation_opened`, `lesson_completed`, `review_answered`, `deck_downloaded`, `issue_reported`. Dùng cùng mã lượt nộp khi thử lại. Đối chiếu thủ công bằng một hành trình mẫu. Không tính nút tải thẻ là hoàn thành bài.

Ví dụ, nếu 100 người bắt đầu và 60 hoàn tất thì cần ít nhất 12 trong 60 người ấy có hoạt động vào đúng ngày D7 để đạt mốc 20%. Lứa 22–28/02 chỉ chốt D7 khi qua hết 07/03. Từ 08/03 mới so sánh trọn tuần 10. Báo cáo sớm tuần 11 chỉ dùng lứa đã đủ ngày. Với dưới 20 người hoàn tất đã qua 7 ngày ở mỗi kênh, chỉ nêu số thô. Đây là tín hiệu định hướng, chưa chứng minh quan hệ nhân quả.

## 7. Quyết định mở beta và vận hành

- [ ] **Nội dung** — Đạt 100 thẻ và 50 cặp đã duyệt, hoặc 50 thẻ và 25 cặp nếu đã chốt bản rút gọn. Không thiếu quyền, không còn đáp án tranh cãi. Mẫu 2 cặp mỗi bài qua lượt kiểm cuối.
- [ ] **Học thật** — Ít nhất 6 trong 10 người thử kín đầu tiên hoàn tất và mở lời giải. Có tối thiểu 3 trường hợp thực tế tạo lịch rồi quay lại làm B. Nếu thiếu, kéo dài thử kín.
- [ ] **Trải nghiệm** — Kiểm tra ở 360 px, máy tính, bàn phím và điện thoại thật. Thử ngắt mạng, nộp hai lần, đổi ngày, không có bài đến hạn, không lưu được dữ liệu và xóa tiến độ. Không lộ B trước lượt ôn.
- [ ] **Quyền riêng tư** — Từ chối đo vẫn học được. Không lẫn dữ liệu giữa người học. Khách không thể quản lý nội dung. Thử xóa dữ liệu cục bộ và yêu cầu xóa sự kiện liên quan.
- [ ] **Anki** — Thử nhập, nhập lại, sửa một thẻ và kiểm tra lịch sử trên hồ sơ thử. Nếu chỉ gói thẻ chưa đạt, tạm ẩn nút tải và hoãn kênh Anki. Có thể mở web khi mọi điều kiện khác đạt.
- [ ] **Vận hành** — Có người phụ trách, liên hệ báo lỗi, chính sách, hạn mức và cảnh báo. Thử 20 phiên học đồng thời trong môi trường thử. Không mất lượt nộp, lỗi máy chủ dưới 1%, 95% lượt chấm dưới 1 giây trong lần thử đó.
- [ ] **Phục hồi** — Kiểm tra phục hồi từ bản sao hằng ngày trong môi trường thử. Mục tiêu phục hồi trong 4 giờ và mất tối đa 24 giờ dữ liệu máy chủ. Dữ liệu chỉ có trên máy người học không nằm trong bản sao đó.
- [ ] **Quyết định** — Ghi lại phiên bản, kết quả, người quyết định và giờ mở. Nếu chưa đạt, giữ ở chế độ thử, chốt ngày kiểm tra lại. Không gửi bài quảng bá cho đến khi được người phụ trách cho phép.

**Nếu có sự cố** — Sai đáp án hoặc quyền sử dụng chưa rõ thì ẩn cặp và dừng bản tải bị ảnh hưởng, giao người duyệt xử lý trong 24 giờ. Nếu mất lượt làm, lộ dữ liệu hoặc chấm sai trên diện rộng, dừng chức năng liên quan ngay, quay về bản ổn định gần nhất, đối chiếu dữ liệu và chạy lại các ca kiểm tra trước khi mở. Ghi nguyên nhân, ảnh hưởng, cách khắc phục và thông báo phù hợp. Kiểm tra hằng ngày trong 72 giờ đầu, sau đó hai lần mỗi tuần.

## 8. Danh sách việc theo thứ tự thực hiện

Mỗi mã gắn với một kết quả có thể nghiệm thu độc lập. Số giờ trong tiêu đề là giờ phụ trách và giờ duyệt. Công việc kỹ thuật khi có kho mã có thể tách thành từng thay đổi nhỏ. Các bước nội dung có thể chạy song song với công việc kỹ thuật sau khi đạt điều kiện đầu vào. Những bước kiểm tra là việc phải thực hiện về sau.

### 01 · Tìm hiểu cách người học ôn lỗi sai

Tuần 1 · Bắt đầu ngay · Phụ trách 4 giờ · Duyệt 0 giờ

Phỏng vấn 5 người đang ôn thi. Nhờ họ mở một câu vừa làm sai và kể lần gần nhất họ ôn lại. Ghi cách học hiện tại, tránh gợi ý tính năng.

**Nghiệm thu** — Có ít nhất 3/5 người cho thấy một lần khó ôn lại lỗi. Nếu ít hơn, sửa giả thuyết và thử lại trước khi làm đại trà.

### 02 · Duyệt nguồn và thử nhập dữ liệu

Tuần 1 · Bắt đầu ngay · Phụ trách 4 giờ · Duyệt 1 giờ

Chốt phạm vi chia sẻ nội dung với người duyệt. Tạo sổ nguồn, tách 100 ID và ghi phiên bản. Lưu dấu vết nguồn khi sửa nghĩa.

**Nghiệm thu** — Đếm 1.250 ID, 100 từ đã chọn, 80 bản nháp và 20 từ trống. Một mục thiếu quyền bị chặn. Chạy lại không tạo bản sao.

### 03 · Viết và thử hai bài đầu

Tuần 1 · Cần xong việc 01, 02 · Phụ trách 8 giờ · Duyệt 3 giờ

Soạn bài 01–02, 20 thẻ và 10 cặp câu. Dùng bản mẫu đơn giản cho 3 người thử làm 5 câu trên điện thoại. Đo phút soạn, duyệt và sửa.

**Nghiệm thu** — Ít nhất 2/3 người tự mở được lời giải và nói đúng vì sao sai. Ghi thời gian mỗi bài. Nếu tốn quá dự kiến, dùng phương án giảm phạm vi.

### 04 · Dựng nền tảng và bản thử nội bộ

Tuần 2 · Cần xong việc 02 · Phụ trách 10 giờ · Duyệt 0 giờ

Tạo dự án web di động, môi trường thử, kiểm tra tự động và dữ liệu mẫu. Tách phiên bản nội dung, bản phát hành và lịch sử người học. Thử nhập không ghi trước.

**Nghiệm thu** — Máy mới dựng được bản thử theo hướng dẫn. Nhập lại hai lần có cùng kết quả. Thử đổi phiên bản và quay lại mà không mất lượt làm.

### 05 · Soạn hai bài tuyển dụng và lịch họp

Tuần 2 · Cần xong việc 03 · Phụ trách 7 giờ · Duyệt 4 giờ

Biên soạn, duyệt bài 03–04 và sửa lỗi phát hiện ở bài mẫu. Gắn mỗi câu A với đúng một câu B và một từ trọng tâm.

**Nghiệm thu** — Lũy kế 40 thẻ và 20 cặp có người duyệt. Không có câu A và B chỉ khác tên riêng hay thứ tự lựa chọn.

### 06 · Cho khách học ngay trên điện thoại

Tuần 3 · Cần xong việc 04, 05 · Phụ trách 10 giờ · Duyệt 0 giờ

Làm trang bài học, 5 câu A, chấm sau khi nộp, lời giải theo phương án đã chọn và nút báo lỗi. Thử ở màn hình hẹp và bằng bàn phím.

**Nghiệm thu** — Khách không cần tài khoản hoàn thành bài. Nộp lại cùng yêu cầu chỉ ghi một lượt. Người học biết mở bài ôn ở đâu.

### 07 · Soạn bài giao hàng và công tác

Tuần 3 · Cần xong việc 05 · Phụ trách 7 giờ · Duyệt 4 giờ

Duyệt bài 05–06. Dùng tình huống nhận hàng, lỗi sản phẩm, vé và hành lý. Tách ví dụ minh họa khỏi hai câu kiểm tra.

**Nghiệm thu** — Lũy kế 60 thẻ và 30 cặp. Từ đích, nghĩa, từ loại, câu ví dụ và lời giải đều phù hợp với tình huống.

### 08 · Lưu lỗi và đặt lịch ôn

Tuần 4 · Cần xong việc 06 · Phụ trách 10 giờ · Duyệt 0 giờ

Đánh dấu sai hoặc đoán, lưu vào sổ riêng trên máy, tính hạn theo ngày Việt Nam. Tạo đường vào mục Đến hạn, ưu tiên câu B chưa thấy.

**Nghiệm thu** — Qua nửa đêm vẫn đúng ngày. Đóng và mở lại còn lịch. Mỗi từ chỉ có một lịch đang hoạt động. Có thao tác xóa dữ liệu cục bộ.

### 09 · Soạn bài khách sạn và bảo trì

Tuần 4 · Cần xong việc 07 · Phụ trách 7 giờ · Duyệt 4 giờ

Duyệt bài 07–08, chú ý tính từ, trạng từ và những từ dễ gây nhầm như complimentary. Thử quy trình ẩn một câu bị phản ánh.

**Nghiệm thu** — Lũy kế 80 thẻ và 40 cặp. Ẩn một câu làm cặp đó ngừng phân phối, không phá lịch sử đã lưu.

### 10 · Theo dõi lượt học và xử lý phản hồi

Tuần 5 · Cần xong việc 08 · Phụ trách 9 giờ · Duyệt 0 giờ

Ghi sự kiện tối thiểu khi người dùng đồng ý. Gắn nguồn chiến dịch, lọc dữ liệu thử, tổng hợp theo ngày. Tạo hộp nhận lỗi có ID phiên bản.

**Nghiệm thu** — Chạy kịch bản từ 3 nguồn, đối chiếu số tay với báo cáo. Từ chối đo lường vẫn học được. Báo lỗi không yêu cầu email.

### 11 · Hoàn tất kho nội dung beta

Tuần 5 · Cần xong việc 09 · Phụ trách 7 giờ · Duyệt 4 giờ

Duyệt bài 09–10. Kiểm kê nguồn từng bản ghi, kiểm tra trùng, ngữ cảnh Anh–Việt và tỷ lệ từ loại. Đóng gói bản ứng viên đầu.

**Nghiệm thu** — Đủ 100 thẻ và 50 cặp. 100 câu đều có 4 lựa chọn, 1 đáp án, lời giải và người duyệt. Mọi mục chưa duyệt đều bị loại.

### 12 · Thử kín cùng 10–20 người

Tuần 6 · Cần xong việc 10, 11 · Phụ trách 7 giờ · Duyệt 2 giờ

Mời người học tự nguyện, quan sát 5 phiên đầu. Cho học trọn một bài, quay lại ngày kế tiếp qua dấu trang, làm câu B và mô tả điểm khó.

**Nghiệm thu** — Có ít nhất 10 lượt bắt đầu thật, ít nhất 6/10 người đầu hoàn thành và mở giải thích. Ghi riêng các phiên không có lỗi cần ôn.

### 13 · Sửa điểm vướng trong phiên đầu

Tuần 6 · Cần xong việc 12 · Phụ trách 8 giờ · Duyệt 2 giờ

Chọn hai vấn đề nhiều người gặp nhất. Soạn trang hướng dẫn ngắn, sửa luồng khi mất kết nối và ghi phiên bản các câu có tranh cãi.

**Nghiệm thu** — Chạy lại với ít nhất 3 người. Không còn lỗi làm mất đáp án hoặc chặn phiên. Xác nhận có 3 người quay lại làm B. Nếu chưa đạt, lặp thử kín thay vì mở rộng.

### 14 · Xuất thẻ văn bản cho Anki

Tuần 7 · Cần xong việc 11 · Phụ trách 7 giờ · Duyệt 1 giờ

Tạo gói TSV UTF-8 từ bản đã duyệt, mẫu loại ghi chú, ghi công, hướng dẫn ánh xạ trường và bản ghi thay đổi. Giữ ID làm trường đầu.

**Nghiệm thu** — Nhập thử vào hồ sơ trống có 100 ghi chú. Nhập lại cùng loại ghi chú và ánh xạ, số lượng không tăng. Sửa một nghĩa và xác nhận cập nhật.

### 15 · Chuẩn bị trang chia sẻ

Tuần 8 · Cần xong việc 13 · Phụ trách 7 giờ · Duyệt 1 giờ

Tạo 10 trang bài có đường dẫn cố định, tiêu đề, ví dụ, ảnh xem trước dùng chữ, liên kết học ngay. Soạn 3 bài giới thiệu, thử đường dẫn gắn nguồn. Giữ nút tải ẩn nếu việc 14 chưa đạt.

**Nghiệm thu** — Mở từ trình duyệt điện thoại vào đúng bài. Link chia sẻ không chứa kết quả, ID người dùng hay câu B. Trang nháp không xuất hiện trong danh sách công khai.

### 16 · Diễn tập phát hành và khôi phục

Tuần 9 · Cần xong việc 13, 15 · Phụ trách 10 giờ · Duyệt 1 giờ

Tách cấu hình môi trường. Kiểm tra quyền quản trị, quyền riêng tư, giới hạn chi phí, sao lưu, thử phục hồi, cảnh báo và quy trình tạm dừng.

**Nghiệm thu** — Khôi phục được bản sao vào môi trường thử và đối chiếu số bản ghi. Chạy bộ kiểm tra phát hành. Có người trực và cách tắt bản lỗi.

### 17 · Đóng gói nội dung và duyệt phát hành

Tuần 9 · Cần xong việc 16 · Phụ trách 6 giờ · Duyệt 3 giờ

Lấy mẫu lại 2 cặp mỗi bài, xử lý báo lỗi tồn, chốt trang nguồn, cam kết sử dụng dữ liệu và kế hoạch từng kênh. Duyệt Anki riêng nếu việc 14 đã đạt.

**Nghiệm thu** — Bảng kiểm phát hành đạt đủ. Người phụ trách ghi quyết định mở hoặc hoãn, tên phiên bản và mốc kiểm tra kế tiếp.

### 18 · Mở beta theo từng kênh

Tuần 10 · Cần xong việc 17 · Phụ trách 10 giờ · Duyệt 1 giờ

Đưa 10 bài lên web, thử 2 bài cộng đồng được phép đăng và 3 video ngắn. Chỉ bật tải TSV và kênh Anki khi việc 14 đã qua kiểm tra. Ghi nhật ký thay đổi.

**Nghiệm thu** — Xác nhận học được từ mỗi liên kết thật trên điện thoại. Có số lượt bắt đầu, hoàn tất và báo lỗi theo nguồn, tách nhóm thử kín.

### 19 · Theo dõi 72 giờ đầu

Tuần 10 · Cần xong việc 18 · Phụ trách 6 giờ · Duyệt 2 giờ

Kiểm tra lỗi nộp bài, đóng góp sửa từ và chi phí mỗi ngày. Phỏng vấn nhanh 3 người bỏ dở nếu họ đã đồng ý. Tách sự cố nội dung khỏi lỗi giao diện.

**Nghiệm thu** — Phân loại xong phản hồi quan trọng. Có bản sửa hoặc ngừng phục vụ nội dung lỗi. Chốt nhóm người học tuần 10 để tính D7.

### 20 · Đánh giá lần quay lại

Tuần 11 · Cần xong việc 19 · Phụ trách 6 giờ · Duyệt 2 giờ

Đo nhóm đã đủ 7 ngày. So sánh theo nguồn và xem từng cặp A/B. Kiểm tra 5 câu nhiều người sai nhất, xem có gợi ý sai hoặc đáp án mơ hồ.

**Nghiệm thu** — Báo cáo có cả tử số và mẫu số. Tách câu sai khỏi câu đoán đúng. Chưa đủ mẫu thì không xếp hạng kênh.

### 21 · Thử một cải tiến có thể đo

Tuần 11 · Cần xong việc 20 · Phụ trách 8 giờ · Duyệt 1 giờ

Chọn một nút thắt. Ví dụ, nếu ít người quay lại, thử cách hiển thị ngày ôn và chỉ dẫn thêm dấu trang. Thử trên bản nội bộ. Giữ nguyên trải nghiệm nhóm tuần 10 cho đến hết 07/03, trừ khi cần sửa lỗi nghiêm trọng. Ghi ngày thay đổi.

**Nghiệm thu** — Mô tả phiên bản trước và sau, chỉ số chính và rủi ro. Kiểm tra lại luồng khách và xóa lịch trước khi mở rộng.

### 22 · Quyết định vòng tiếp theo

Tuần 12 · Cần xong việc 20, 21 · Phụ trách 6 giờ · Duyệt 2 giờ

Tổng hợp D7 nhóm đã qua 7 ngày, đối chiếu chất lượng, thời gian biên tập và chi phí. Phỏng vấn 5 người, gồm cả người bỏ dở nếu có thể.

**Nghiệm thu** — Chọn một việc trong ba hướng, mở rộng từ vựng, sửa trải nghiệm hoặc tiếp tục thu mẫu. Ghi rõ số liệu và người chịu trách nhiệm.

### 23 · Bàn giao và lập kế hoạch tháng tới

Tuần 12 · Cần xong việc 22 · Phụ trách 5 giờ · Duyệt 1 giờ

Ghi thay đổi, cập nhật bản dữ liệu mở, kiểm tra lại hướng dẫn cập nhật Anki hoặc ghi việc còn chờ nếu chưa có gói tải. Chọn 2 bài tiếp theo theo phản hồi và độ phủ động từ, tính từ, trạng từ.

**Nghiệm thu** — Có danh sách 4 tuần, dự toán theo giờ thực tế, lịch kiểm tra lỗi và danh sách nội dung đang tạm ẩn.

## 9. Sau tuần 12

1. **Thiếu mẫu** — Duy trì phạm vi hiện tại thêm hai tuần. Tìm thêm người thử ở kênh có nhiều người hoàn tất. Không suy ra D7 bằng 0 nếu chưa đủ thời gian quan sát.
2. **Nhiều người vào nhưng ít người hoàn tất** — Quan sát 5 phiên học trên điện thoại. Sửa một điểm vướng và đo lại trước khi thêm bài.
3. **Hoàn tất tốt nhưng ít người quay lại** — Thử hướng dẫn mở lại sổ lỗi, cách hiển thị lịch và giá trị của câu B. Nếu có nhu cầu học nhiều thiết bị, ưu tiên đồng bộ tài khoản.
4. **Người học quay lại nhưng làm B kém** — Kiểm tra độ khó của từng cặp, viết lại lời giải, thử câu B thay thế và giữ phiên bản riêng khi đo.
5. **Đạt các mốc và nội dung ổn định** — Bổ sung 2 bài trước, ưu tiên động từ và trạng từ. Hướng tới 300 thẻ sau khi đo lại chi phí. Nếu nhiều người yêu cầu nghe, thử 10 câu Part 2 tự soạn có kịch bản, lời giải, quyền âm thanh và kiểm tra nghe thật. Chọn một hướng trong mỗi đợt 4 tuần.

Mỗi thay đổi phạm vi ghi ngày, lý do, việc bị ảnh hưởng, giờ cần thêm và người quyết định. Nếu một bước không đạt, quay lại phiên bản gần nhất đã đạt và chỉ tiếp tục những việc độc lập. Không ghi đề xuất thành kết quả đã hoàn thành.

*TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.*<br>
*TOEIC® is a registered trademark of ETS. This product is not endorsed or approved by ETS.*
