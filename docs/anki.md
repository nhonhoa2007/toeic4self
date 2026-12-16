# Nhập 100 thẻ Anh–Việt vào Anki Desktop

Tệp TSV là văn bản UTF-8, mỗi dòng một ghi chú, không có hàng tiêu đề. Mỗi ghi chú tạo một thẻ. Lịch ôn Anki và lịch ôn trên web hoạt động độc lập. Tệp chỉ chứa từ vựng và thông tin nguồn, không kèm câu A/B, hình, âm thanh hoặc lịch sử cá nhân.

Ngày 16/12/2026 đã thử bằng **thư viện Anki cài sẵn 26.11, build 3bd44804**, trên collection TEST mới riêng tư: đủ 100 ghi chú/100 thẻ, nhập lại không tăng số, sửa một nghĩa cập nhật đúng một ghi chú, lịch và bản ghi ôn do scheduler Anki tạo vẫn giữ nguyên. Backend Anki cũng kết xuất đủ 100 mặt trước/sau. Đây chưa phải thao tác tương tác trên Anki Desktop với bộ nội dung thật đã duyệt. Xem [biên bản và giới hạn](anki-validation.md); giữ `ANKI_ENABLED=0` đến khi đủ nghiệm thu và người phụ trách cho phép.

## Chạy lại kiểm tra cách ly bằng thư viện Anki

Máy cần có thư viện Python của Anki cùng backend native, pnpm và các gói dự án. Lệnh mặc định dùng `/usr/bin/python` như launcher Anki được cài trên máy kiểm tra; nếu bản cài khác, đặt `ANKI_PYTHON` thành đường dẫn Python có thư viện Anki tương ứng. Không cài plugin hoặc gói Python bằng lệnh này.

```sh
bash scripts/test-anki.sh
```

Lệnh tạo bản phát hành có nhãn TEST bằng fixture sẵn có, xuất TSV qua CLI thật rồi nhập bằng importer/scheduler native của Anki. Mọi dữ liệu nằm trong thư mục `/tmp/toeic-anki.*` mới, mode 0700; không chạy launcher/GUI, không tìm hồ sơ có sẵn, không gọi sync hay chạm tài khoản. Mặc định dọn collection và TSV khi kết thúc. Dùng `ANKI_TEST_KEEP=1 bash scripts/test-anki.sh` để giữ bộ TEST, bản sửa một nghĩa, collection và `result.json` cho người kiểm tra; vị trí được in ra sau khi chạy. Các tệp đó chỉ để nghiệm thu, không phân phối như bộ thật.

## Tạo loại ghi chú một lần

Sao lưu hồ sơ trước khi nhập. Trong **Tools → Manage Note Types**, tạo một loại riêng từ Basic, đặt tên dễ nhận biết như `Chạm Từ Part 5`. Đổi tên hai trường có sẵn, thêm các trường còn lại và sắp xếp đúng thứ tự sau.

| Cột | Tên trường | Nội dung |
| --- | --- | --- |
| 1 | ID | Mã từ ổn định, dùng đối chiếu khi nhập lại |
| 2 | Từ | Từ tiếng Anh, giữ nguyên dấu |
| 3 | Từ loại | Từ loại trong nghĩa đang học |
| 4 | Nghĩa Việt | Nghĩa theo ngữ cảnh |
| 5 | Cụm từ | Cách kết hợp thường gặp |
| 6 | Ví dụ | Câu tiếng Anh |
| 7 | Dịch ví dụ | Bản dịch tiếng Việt |
| 8 | Nguồn | Tác giả, đường dẫn, thay đổi và giấy phép |
| 9 | Phiên bản | Số phiên bản bài chứa thẻ |

Trong **Cards**, giữ một mẫu thẻ. Mặt trước chỉ hiện từ.

```html
{{Từ}}
```

Mặt sau hiện phần giải nghĩa và ghi công.

```html
{{FrontSide}}
<hr id=answer>
{{Từ loại}} · {{Nghĩa Việt}}<br>
{{Cụm từ}}<br>
{{Ví dụ}}<br>
{{Dịch ví dụ}}<br>
<small>{{Nguồn}} · {{Phiên bản}}</small>
```

## Nhập và cập nhật

1. Chọn **File → Import**, mở tệp `.tsv`. Chọn loại ghi chú vừa tạo và bộ thẻ đích. Chọn **Tab**, tắt **Allow HTML in fields**. Nếu bộ chọn tệp ẩn TSV, dùng tùy chọn hiện mọi tệp hoặc đổi đuôi bản sao thành `.txt`.
2. Trong phần xem trước, kiểm tra đủ 9 cột, ánh xạ từng cột theo bảng. Cột đầu phải vào trường **ID**, giữ nguyên cả tiền tố và số 0. Không gán cột này cho GUID, thẻ gắn nhãn hay bộ thẻ. Dòng đầu là dữ liệu.
3. Đặt phạm vi đối chiếu theo loại ghi chú (**Note Type**), chọn cập nhật ghi chú có sẵn (**Update**). Nhập lần đầu trên hồ sơ trống cần có 100 ghi chú và 100 thẻ. Kiểm tra mặt trước không hiện ID.
4. Khi có bản sửa, dùng lại đúng loại, thứ tự và cách ghép theo trường đầu. Sao lưu các chỉnh sửa cá nhân vì trường được ánh xạ có thể bị ghi đè. Nếu xem trước cho thấy sẽ thêm lại cả bộ, dừng và kiểm tra loại ghi chú và cột ID.

Xem [hướng dẫn nhập tệp văn bản của Anki](https://docs.ankiweb.net/importing/text-files.html).

## Kiểm tra trước khi mở tải

Người phụ trách dùng [bản đã duyệt](release.md) trên máy biên tập. Lệnh xuất riêng để thử ngay cả khi website còn tắt tải. Lệnh đọc `DISABLED_CARD_IDS` từ môi trường của tiến trình, không tự nạp tệp cấu hình Compose. Nếu đang ẩn bài, dừng cả việc xuất và chia sẻ các bản TSV đã lưu. Cả API và lệnh xuất chỉ cho phép tải khi danh sách chặn để trống.

Kết quả thư viện trên dữ liệu TEST không duyệt thay 10 bài thật, không xác nhận hộp thoại ánh xạ cột của Desktop hoặc độ dễ đọc trong Qt WebView. Các bước tương tác dưới đây vẫn cần người phụ trách làm trên **hồ sơ thử mới** với bộ đã duyệt; không mở collection chính để nghiệm thu. Dùng [mẫu ghi kết quả](anki-validation.md#mẫu-nghiệm-thu-tương-tác-còn-chờ) để lưu bằng chứng.

```sh
pnpm content:release deck releases/ban-01.json releases/ban-01.tsv
```

- Trên Anki Desktop, tạo hồ sơ thử trống, nhập và kiểm đếm. Học một thẻ, ghi lại ID, số lượt ôn, lịch và lịch sử của thẻ.
- Nhập lại đúng tệp. Tổng số vẫn phải là 100 ghi chú, lịch và lịch sử giữ nguyên.
- Trên **bản sao thử** của TSV, sửa riêng nghĩa ở cột 4 của thẻ vừa học rồi nhập lại. Kiểm tra đúng một ghi chú cập nhật, tổng số và lịch sử không đổi. Không phân phối bản sao thử. Khi tăng phiên bản của cả bài, cột 9 của mười thẻ bài đó cũng thay đổi.
- Ghi ngày, người thử, phiên bản Anki Desktop, băm bản phát hành, ID đã thử và kết quả vào nhật ký. Chỉ đặt `ANKI_ENABLED=1` sau khi kiểm tra đạt và người phụ trách đồng ý. Khi thay bản, tắt tải và kiểm lại. `GET /api/deck` xuất cùng dữ liệu với lệnh trên. Tắt bất kỳ thẻ nào bằng `DISABLED_CARD_IDS` sẽ dừng tải toàn bộ bộ thẻ.

## Nguồn và thay đổi

Toàn bộ 100 mục dùng [TOEIC® Service List 1.2](https://www.newgeneralservicelist.com/toeic-service-list) của Charles Browne và Brent Culligan. 80 mục có thêm [Scenewords](https://github.com/goodspeed2011/scenewords) của Dictation Trainer, xem [giấy phép tại phiên bản nguồn](https://github.com/goodspeed2011/scenewords/blob/f3f2bfdbb01a515cb871b0bfd32d09161739d309/CONTENT_LICENSE.md). Nhóm biên tập chọn và nhóm từ, biên soạn nghĩa Việt, cụm từ, ví dụ và bản dịch. Khi chia sẻ nội dung chuyển thể, giữ thông tin ghi công, nêu thay đổi và dùng [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Xem [lịch sử sửa bản nháp](content.md). Chưa có bản thật được duyệt phát hành.

TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.
