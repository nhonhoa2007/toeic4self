# Kiểm tra Anki bằng collection TEST · 16/12/2026

**Đạt phần importer/scheduler/render của thư viện Anki cài sẵn; còn chờ nghiệm thu Desktop tương tác và bộ thật đã duyệt.** Không bật tải Anki, không phê duyệt nội dung thật, không mở hồ sơ hiện có, không sync và không công bố bộ thẻ. `ANKI_ENABLED=0` giữ nguyên.

## Môi trường và cách cách ly

- Launcher có sẵn là `/usr/bin/anki`, dùng `/usr/bin/python`; không chạy launcher hoặc GUI. Metadata `anki` và `aqt` đều là **26.11**, build Anki **3bd44804**; Python **3.14.10**.
- Chỉ gọi `anki.collection.Collection`, importer CSV, scheduler v3 và renderer template từ bản cài sẵn. Collection nằm trong thư mục TEST mới mode 0700, đường dẫn được kiểm tra trước khi mở. XDG config/data/cache đều trỏ vào thư mục thử, biến display và D-Bus được bỏ khỏi tiến trình con; không đọc danh sách profile/prefs của người dùng.
- Dữ liệu đến từ `tests/release-fixture.ts`: 10 bài có tên TEST, tác giả/người duyệt đều ghi TEST. CLI `content:release verify` và `content:release deck` thật được dùng để xác minh và xuất TSV. Không tạo quyết định duyệt cho bài thật và không sửa `content/lessons.json`.
- Scheduler trả lời **EASY tự động trong kiểm thử**, ghi đúng một dòng `revlog` của Anki và trạng thái ôn; đây là lịch sử kỹ thuật của collection TEST, không phải hành vi của người học. Không gọi hàm sync hoặc tài khoản.

## Lệnh tái lập

```sh
bash scripts/test-anki.sh
ANKI_TEST_KEEP=1 bash scripts/test-anki.sh
```

Lệnh đầu tự dọn thư mục tạm. Lệnh thứ hai giữ bộ TEST và in vị trí để người kiểm tra có thể dùng lại; gồm `test.tsv`, `test-one-meaning-updated.tsv`, `profile/TEST/collection.anki2`, bản phát hành TEST và `result.json`. Không cần thay `package.json`; có thể chạy trực tiếp bằng Bash. Dùng `ANKI_PYTHON=/đường/dẫn/python` nếu thư viện Anki nằm trong runtime khác.

## Kết quả lần giữ bằng chứng

Lệnh `ANKI_TEST_KEEP=1 bash scripts/test-anki.sh` trả mã **0**, hoàn tất **20:00:57 +07:00 ngày 16/12/2026**, với **12 nhóm kiểm tra** trong `result.json`. Thư mục bằng chứng cục bộ là `/tmp/toeic-anki.F3r7vdNN`; đây là dữ liệu tạm TEST trên máy hiện tại, không phải liên kết bền vững của kho mã. Chạy lại lệnh để tạo một bộ mới khi thư mục đã bị dọn.

Lệnh mặc định `bash scripts/test-anki.sh` cũng trả mã **0** lúc **20:03:04 +07:00**, qua cùng 12 nhóm và tự dọn thư mục `/tmp/toeic-anki.t3yV09sl`. `bash -n scripts/test-anki.sh`, phân tích cú pháp Python và `git diff --check` đều đạt.

| Bước | Ghi chú mới | Cập nhật | Trùng giữ nguyên | Tổng ghi chú/thẻ |
| --- | ---: | ---: | ---: | --- |
| Nhập TSV lần đầu | 100 | 0 | 0 | 100 / 100 |
| Nhập lại cùng TSV | 0 | 0 | 100 | 100 / 100 |
| Đảo thứ tự dòng và chỉ sửa nghĩa của một ID | 0 | 1 | 99 | 100 / 100 |

Anki ghi trường hợp sửa CSV theo ID trong `log.first_field_match`, còn `log.updated` dùng nhánh đối chiếu khác. Bộ kiểm tra xác nhận cả log lẫn nội dung thực của collection; không dựa riêng vào tên bộ đếm.

| Phạm vi | Bằng chứng |
| --- | --- |
| Cấu trúc TSV và ID | 100 dòng UTF-8, mỗi dòng 9 cột; 100 ID `tsl12-XXXX` riêng biệt. ID ở trường đầu, phạm vi đối chiếu Note Type, cập nhật Update, không ghép GUID. Đảo toàn bộ thứ tự dòng vẫn cập nhật đúng ID đã học. |
| Dữ liệu | Đối chiếu đủ 9 trường của cả 100 ghi chú sau khi importer xử lý; giữ `résumé`, nghĩa tiếng Việt và bản dịch có dấu. |
| Ghi công | 100 trường nguồn chứa đúng TSL 1.2/Charles Browne/Brent Culligan, đường dẫn, nội dung thay đổi và CC BY-SA 4.0 từ bản TEST; đúng 80 mục có thêm Scenewords/Dictation Trainer. Trường phiên bản khớp bài. |
| Lịch và lịch sử | Scheduler Anki ghi một lần EASY cho ID **tsl12-0019**: `reps=1`, `type=2`, `queue=2`, interval **4 ngày** trong lần ghi này. So toàn bộ hàng của mọi card và hàng `revlog` trước/sau cả hai lần nhập: giữ nguyên. Khoảng ôn do scheduler tạo có thể khác ở lần chạy mới. |
| Bản sửa một nghĩa | Chỉ ghi chú ứng với ID đã học đổi trường Nghĩa Việt; ID nội bộ, 8 trường còn lại và 99 ghi chú khác giữ nguyên. Câu thử có tiếng Việt, `résumé`, `&` và dấu `< >` để kiểm tra chế độ văn bản thường. |
| Kết xuất | Backend Anki kết xuất đủ 100 mặt trước/sau bằng template trong hướng dẫn: mặt trước chỉ có từ, không hiện ID; mặt sau có nghĩa và ghi công. Nghĩa sửa với ký tự đặc biệt vẫn hiển thị như văn bản. Không chạy Qt WebView, không đánh giá font/kích thước/bố cục bằng mắt. |
| Lưu bền | Đóng và mở lại collection TEST vẫn có 100 ghi chú/100 thẻ, đúng ID/nghĩa sửa, trạng thái card và một dòng lịch sử ôn. |

Băm bản TEST có xác minh: `78a8024ca1029a50f2542395027cb931390478c2e4941d1333c0e96d5521915d`. Băm SHA-256 byte TSV: `03c3eac32cd3827e088eba8d857837da3d488bdc9a3e42e71ce9b1087e017c39`. Băm bản phát hành thay đổi ở lần tạo mới vì thời điểm đóng gói/phiếu TEST thay đổi; TSV không có thời điểm đó.

Các lỗi trong lúc dựng harness được xử lý trước lần đạt: trường tùy chọn protobuf cần bỏ hẳn thay vì gán cột 0; chọn deck TEST trước khi lấy hàng đợi; đọc đúng bộ đếm `first_field_match`. Không phát hiện lỗi exporter hoặc Anki trong lần kiểm tra hoàn chỉnh. Không cộng 12 nhóm Python này vào số ca Vitest/Playwright của dự án.

## Mẫu nghiệm thu tương tác còn chờ

Người phụ trách tạo hồ sơ Desktop thử mới, không đăng nhập hoặc sync; dùng [hướng dẫn 9 trường](anki.md) trên **bộ nội dung thật đã được duyệt**. Không dùng kết quả dưới đây như phê duyệt đã có; mọi ô còn trống.

| Mục cần ghi | Kết quả thực tế cần điền |
| --- | --- |
| Người thử / ngày / phiên bản Desktop / hệ điều hành | Chưa thực hiện |
| Mã/băm release đã duyệt và băm TSV | Chưa có bộ thật đã duyệt |
| Tên hồ sơ thử, loại ghi chú, bộ thẻ | Chưa thực hiện |
| Hộp thoại nhập: Tab, HTML tắt, đủ 9 cột, trường đầu ID, Note Type, Update | Chưa kiểm tra tương tác |
| Nhập đầu: 100 ghi chú / 100 thẻ | Chưa kiểm tra tương tác trên bộ thật |
| ID học thử, số lượt ôn, hạn/interval và ảnh Card Info/lịch sử trước nhập lại | Chưa thực hiện |
| Nhập lại: số lượng và Card Info/lịch sử giữ nguyên | Chưa kiểm tra tương tác trên bộ thật |
| Bản sao TSV sửa đúng một nghĩa: một ghi chú cập nhật, còn 99 giữ nguyên | Chưa kiểm tra tương tác trên bộ thật |
| Mặt trước/sau trong Qt: dấu Việt, résumé, nghĩa, ghi công, ID ẩn | Chưa kiểm tra bằng mắt trên Desktop |
| Card Info/lịch sử sau cập nhật và mở lại | Chưa kiểm tra tương tác trên bộ thật |
| Người quyết định cho phép tải / thời điểm / phiên bản | Chưa có quyết định; giữ `ANKI_ENABLED=0` |

## Đối chiếu nguồn chính thức

- [Anki Manual: Text Files](https://docs.ankiweb.net/manual/importing/text-files) quy định UTF-8, cách ghép theo trường đầu và phạm vi Note Type; cập nhật tại chỗ giữ lịch của card. Dùng ID sản phẩm ở trường đầu thay vì gán thành GUID nội bộ.
- [Collection API trong mã nguồn Anki 26.11](https://github.com/ankitects/anki/blob/26.11/pylib/anki/collection.py) chuyển `get_csv_metadata`/`import_csv` sang backend native và mở collection theo đường dẫn cụ thể. Tệp cài sẵn trên máy khớp byte với nguồn chính thức tag 26.11 khi kiểm tra.
- [Scheduler v3 của Anki 26.11](https://github.com/ankitects/anki/blob/26.11/pylib/anki/scheduler/v3.py) cung cấp `get_queued_cards`, `build_answer`, `answer_card` được gọi trong bài thử; tệp cài sẵn khớp nguồn cùng tag.
- [Text importer native 26.11](https://github.com/ankitects/anki/blob/26.11/rslib/src/import_export/text/import.rs) phân loại cập nhật theo trường đầu vào `first_field_match`, tách với cập nhật theo GUID.
- [Card renderer API 26.11](https://github.com/ankitects/anki/blob/26.11/pylib/anki/cards.py) là nguồn cho `question()`/`answer()` dùng để kiểm template; kết quả HTML từ backend chưa thay kiểm tra Qt WebView.

Các tài liệu và nguồn trên được đọc từ hệ thống phân phối Anki chính thức; không tải hoặc thực thi plugin hay mã thử từ bên ngoài.
