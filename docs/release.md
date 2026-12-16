# Duyệt và chuyển bản Part 5

**Cả 10 bài thật phiên bản 2 đều chờ duyệt.** Chỉ chạy bước chuẩn bị cho bài thật khi chưa có người duyệt độc lập. Việc nhập kho từ, [rà soát v2](content-review-v2.md) hoặc chạy kiểm thử không cấp quyền phát hành. Các lệnh chạy từ thư mục gốc dự án.

## 1. Tạo phiếu cho đúng bản

Trên máy biên tập, chạy `pnpm content:review v2` **một lần** nếu chưa có bộ v2. Lệnh từ chối thư mục đã tồn tại. Dùng tên đợt riêng khi có thay đổi. Thư mục `releases/` nằm ngoài Git, cần lưu riêng với quyền truy cập hạn chế.

| Tệp trong `releases/v2/` | Khi nào dùng |
| --- | --- |
| `01-de.md` | Chỉ giao tệp này cho người giải trước. Ghi lựa chọn và dấu hiệu cho cả 100 câu. |
| `02-doi-chieu.md` | Mở sau khi giải xong. Kiểm tra băm từng bài, 100 thẻ, đáp án và 400 lời giải. |
| `duyet.json` | Lưu bản trắng gốc. Dùng bản sao `releases/duyet-01.json` để ghi quyết định thực tế. |

Kiểm tra ứng viên và phiếu đang dùng trước khi giao người duyệt. Hai lệnh dưới chỉ đọc; với ứng viên chưa có quyết định độc lập, mã thoát **2** là kết quả đang chờ bình thường.

```sh
pnpm content:release status
pnpm content:release status releases/v2/duyet.json
```

`status [duyet.json]` kiểm tra lại ứng viên, bộ nguồn và bảng chọn trước khi đọc quyết định. Kết quả JSON có `ready`, `exitCode`, mười dòng `lessons` với `id`, `version`, `status`, `action` và các lỗi chung trong `errors`. Không có tên người biên soạn/người duyệt, thời điểm riêng hay dữ liệu trường lạ. Không truyền phiếu thì cả mười bài đều `pending`; lệnh không tự tìm hoặc suy đoán quyết định trong thư mục phát hành.

| Trạng thái từng bài | Hành động tiếp theo |
| --- | --- |
| `pending` | Chưa có dòng quyết định hoặc phiếu vẫn chờ; giao giải độc lập và đối chiếu. Các ô trống của mẫu `prepare` được phép trong trạng thái này. |
| `approved` | Quyết định hợp lệ, phiên bản và băm khớp ứng viên. Tiếp tục kiểm cuối và quyết định phát hành. |
| `stale` | Phiên bản hoặc băm không khớp. Giữ phiếu cũ, tạo bộ mới bằng tên riêng và duyệt lại phần thay đổi; không sửa băm bằng tay. |
| `invalid` | Sửa trường được chỉ ra, quyết định trùng hoặc sai thứ tự; cần danh tính độc lập và thời điểm thực có múi giờ. |

Mã thoát `0` chỉ khi đủ mười quyết định `approved`, đúng thứ tự 01–10 và vượt cùng kiểm tra chặt của `build`. Mã `2` khi còn bài chờ hoặc thiếu quyết định và không có lỗi khác. Mã `1` khi có bài `stale`/`invalid`, JSON không đọc được, dòng thừa/không rõ bài, tham số sai hoặc nguồn/ứng viên không hợp lệ; lỗi nguồn/ứng viên được báo ở stderr trước khi có bảng đáng tin cậy. Nếu vừa có bài chờ vừa có lỗi, mã `1` ưu tiên. Đừng đặt lệnh dự kiến trả `2` trong chuỗi `set -e` mà chưa xử lý mã này.

Lệnh không ghi phiếu, tạo tệp phát hành hoặc bật nội dung. `ready: true` chỉ xác nhận các quyết định nội dung đủ điều kiện cho `build`; vẫn cần bằng chứng kiểm cuối hai cặp mỗi bài và quyết định vận hành riêng. `build`/`verify` vẫn từ chối toàn bộ đợt khi thiếu một phê duyệt hợp lệ.

**Giao việc ngay với bộ v2** — Người phụ trách xác nhận một người đủ năng lực Anh–Việt khác người biên soạn và lịch giải. Giao trước riêng `releases/v2/01-de.md`; sau khi nhận lại lựa chọn và dấu hiệu đủ 100 câu mới giao `02-doi-chieu.md`. Dùng [hướng dẫn và mẫu bằng chứng riêng](content.md#bàn-giao-cho-người-duyệt) để ghi kết quả, giữ nguyên phiếu trắng v2 và ghi quyết định thực vào một bản sao tên riêng như `releases/duyet-v2-review.json`. Sau khi người duyệt điền, chạy `pnpm content:release status releases/duyet-v2-review.json`; còn câu tranh cãi thì giữ `pending`. Không tạo lại thư mục v2 khi bộ này còn khớp.

Lệnh đọc `content/lessons.json`, dùng `readImport()` kiểm tra 1.250 mục từ và bảng mục 3 trong [kế hoạch](../Ke-hoach-12-tuan.md). Mỗi thẻ phải khớp ID, bài, vị trí, từ có dấu, nguồn và giấy phép. Bản này cố định nguồn 1.0.0, 80 mục có hai nguồn và 20 mục chỉ có TSL. Nếu thay nguồn hoặc kế hoạch, cần rà quyền, cập nhật phiên bản, ghi công và hai mã băm trong `src/server/release-format.ts` sau khi kiểm tra thay đổi. Mã thứ nhất do `readImport()` trả về. Mã thứ hai băm mảng các hàng `[lessonId, card.id, card.word, card.license, card.sourceIds]` theo thứ tự kế hoạch.

Mẫu gồm 10 dòng quyết định, mỗi bài một dòng. Mã SHA-256 từng bài bao gồm thông tin nguồn, mã bài, tiêu đề, phiên bản, thẻ, cặp A/B, các lựa chọn, đáp án và lời giải sau khi kiểm tra cấu trúc. Mọi lệnh tạo tệp đều từ chối ghi đè.

1. Giữ nguyên `id`, `version`, `sha256` và thứ tự. Điền `author` bằng định danh thật của người biên soạn. Dùng cùng quy ước định danh cho cả hai vai trò.
2. Người khác giải từng câu trước khi xem đáp án rồi đối chiếu [bảng kiểm Anh–Việt](content.md). Khi chấp thuận **toàn bộ bài**, người đó điền `reviewer`, `reviewedAt` theo ISO 8601 có `Z` hoặc độ lệch như `+07:00` và đổi `decision` từ `pending` sang `approved`. Ghi thời điểm thực, không dùng ngày trần hay thời điểm tương lai. Giữ bằng chứng duyệt riêng trong kho hạn chế truy cập.
3. Còn tranh cãi thì giữ `pending`. Khi sửa, tăng `version` của bài, tạo phiếu mới và duyệt lại phần thay đổi. Chỉ giữ quyết định cũ khi cả mã bài, phiên bản và băm khớp. Không sửa băm bằng tay.

## 2. Đóng gói sau khi duyệt đủ

```sh
pnpm content:release build releases/duyet-01.json releases/ban-01.json
pnpm content:release verify releases/ban-01.json
```

Thiếu một quyết định hợp lệ sẽ chặn cả đợt. Bản JSON chứa 10 bài, 100 thẻ, 50 cặp, thông tin nguồn, quyết định, thời điểm đóng gói và băm tổng. Mã in ra là băm trên dữ liệu chuẩn hóa, không phải băm byte của tệp. Lưu mã này ở nhật ký riêng kèm tên bản, người quyết định, kết quả kiểm lại hai cặp mỗi bài, giờ mở hoặc hoãn, lịch kiểm tiếp và kết quả [thử Anki](anki.md). Đối chiếu lại mục 7 của kế hoạch trước khi mở.

Kiểm tra tên khác nhau và mã băm giúp phát hiện tự duyệt cùng định danh, dùng nhầm phiếu và sửa nhầm tệp. Người có quyền ghi có thể tự tạo lại mã băm. Cần xác minh danh tính và phiếu gốc trong quy trình vận hành, hạn chế quyền ghi và chỉ cấp quyền đọc bản đã chốt cho máy chủ. Giữ JSON ngoài `public` và ngoài gói trình duyệt vì có đáp án, câu ôn và tên người duyệt.

## 3. Chuyển bản và quay lại

- Khi chạy trực tiếp, đặt `CONTENT_RELEASE_PATH` thành đường dẫn **tuyệt đối** đến bản đã kiểm và khởi động lại khi đổi biến. Đặt `REVIEW_SECRET` ngẫu nhiên tối thiểu 32 ký tự, lưu riêng và dùng cùng khóa trên mọi máy phục vụ. Có thể sinh bằng `openssl rand -hex 32`. Giữ `LOCAL_DRAFTS=0` và `ANKI_ENABLED=0` khi chưa duyệt bản tải.
- Với Compose, tệp trên máy chủ là `releases/active.json`, gắn chỉ đọc vào `/release/active.json`. Giữ từng bản cũ riêng. Ví dụ dưới đây áp dụng trên Linux khi người vận hành có quyền đặt nhóm và đã xác nhận GID 1000 của tài khoản chạy web. Thay GID theo môi trường. Chỉ chạy sau khi được phép chuyển bản.

```sh
set -e
candidate=releases/ban-01.json
pnpm content:release verify "$candidate"
install -m 0440 -g 1000 "$candidate" releases/active.next
mv -T releases/active.next releases/active.json
bash scripts/infra-compose.sh up -d --no-deps --no-build --force-recreate --wait web
curl -fsS http://127.0.0.1:3000/api/ready
```

Đổi tên tệp trong cùng thư mục để tránh đọc dở. Với bind mount từng tệp, cần tạo lại container web sau khi đổi tên. `/api/ready` còn cần kết nối tới lược đồ PostgreSQL của dịch vụ. Đối chiếu danh sách bài và phiên bản trên `/api/lessons`. Chạy `pnpm test:production` trên bản sao cục bộ có đủ 10 bài.

Nếu có lỗi, chọn bản ổn định trước làm `candidate`, kiểm lại băm đã lưu và lặp lại các bước trên. Khi thay định dạng hoặc bộ nguồn, dùng cả phiên bản ứng dụng tương thích với bản cũ. Giữ nguyên khóa ký nếu khóa an toàn. Kiểm lại phiên bản, chấm câu A, thử mã hẹn B đã đến hạn của bản cũ và giữ tải Anki tắt đến khi kiểm lại. Thao tác đổi tệp không khôi phục lịch ôn đã ghi đè trên trình duyệt. Xem [quy trình quay lại và xử lý sự cố](deployment.md).

Máy chủ đọc lại tệp trên mỗi yêu cầu, chỉ tái sử dụng kết quả kiểm khi nội dung tệp giống hệt. Thiếu khóa, sai đường dẫn, tệp hỏng hoặc sai kiểm duyệt đều làm bài ngừng phục vụ, kể cả trên máy cục bộ. Muốn học nháp phải **gỡ** biến đường dẫn và dùng loopback ở chế độ phát triển hoặc đặt `LOCAL_DRAFTS=1` trên máy riêng có tệp nháp. Không đưa máy nháp qua proxy.

**Sự cố một thẻ** — Đặt `DISABLED_CARD_IDS` bằng danh sách ID cách nhau bằng dấu phẩy rồi khởi động lại dịch vụ với cấu hình mới. Bất kỳ thẻ nào bị tắt, kể cả thẻ bổ trợ, sẽ ẩn cả bài khỏi API và trang học. Các bài còn lại vẫn đủ năm câu. Tạm dừng toàn bộ bản tải. Nếu ẩn hết bài, dịch vụ báo chưa sẵn sàng. Kiểm tra ID và kết quả trên API. Giao người duyệt xử lý trong 24 giờ, chỉ bỏ chặn sau khi kiểm lại.

## Chấm và ôn

Mã câu API của bản phát hành được tạo từ băm bài và ID câu gốc. Luôn dùng mã do API trả về. Gửi cả `version` khi chấm. Mã của bài đã sửa có thể trả 404, phiên bản không khớp trả 409. Tải lại bài trước khi tiếp tục. Có thể tra mã API khi xử lý báo lỗi bằng `getContent(host)` trên đúng bản lưu trữ.

Khi A sai hoặc có đánh dấu đoán, lưu `reviewToken` từ kết quả chấm. Gửi lại cùng mã thẻ khi xin B và cùng mã câu khi chấm B. Máy chủ kiểm HMAC gắn với thẻ, phiên bản, câu B, khoảng ôn và hạn theo ngày Việt Nam. Mã thiếu, sai hoặc chưa đến hạn trả 403. Theo `src/lib/study/schedule.ts`, sai hoặc đoán hẹn ngày mai, đúng không đoán chuyển sang 3 rồi 7 ngày tính từ ngày làm. Hoàn tất mốc 7 ngày thì không cấp mã mới. Đổi khóa hoặc sửa bài làm mất hiệu lực mã cũ. Luyện lại để tạo lịch mới.

Máy chủ không lưu lịch cá nhân. Mã đã đến hạn có thể dùng lại hoặc chia sẻ, nên tránh ghi mã vào nhật ký và URL. Trình duyệt quản lý lịch hiện hành và xử lý nộp lặp.

## Diễn tập cách ly cho người tích hợp

Kiểm tra trực tiếp các hàm API, không cần máy chủ web, Docker hoặc PostgreSQL. Các ca thử dùng tệp TEST tạm để đổi bản rồi quay lại, kiểm tra mã hẹn B, ẩn bài và tải TSV. Với bài thật chỉ đọc nháp và kiểm tra phiếu trống bị chặn.

```sh
pnpm test tests/release.test.ts src/server/api.test.ts tests/lesson-integration.test.ts tests/review-integration.test.ts
```

Để thử thêm máy chủ, dùng bản build trong bản sao tạm tách khỏi cấu hình thật. Chỉ bật tải dưới đây cho dữ liệu TEST ở loopback.

```sh
set -e
fixture=$(NODE_ENV=test pnpm exec tsx tests/release-fixture.ts)
pnpm content:release verify "$fixture"
pnpm content:release deck "$fixture" "$(dirname "$fixture")/test.tsv"
CONTENT_RELEASE_PATH="$fixture" REVIEW_SECRET="$(openssl rand -hex 32)" ANKI_ENABLED=1 pnpm start -p 3210
```

Từ terminal khác chạy `SMOKE_PORT=3210 pnpm test:production`. Dừng máy chủ rồi dọn JSON và TSV cùng thư mục tạm. Để thử cả PostgreSQL và trình duyệt, xem `pnpm test:release` trong [hướng dẫn vận hành](deployment.md).

Trình tạo dữ liệu chỉ chạy dưới `NODE_ENV=test`, dựng đề và lời giải tổng hợp có nhãn TEST từ danh sách từ, không nhận bài thật hay phiếu từ bên ngoài. Không đưa dữ liệu thử vào thư mục phát hành hay triển khai lên mạng. Máy chủ dùng cùng quy trình kiểm cho tệp thử, không có cờ bỏ qua kiểm duyệt.
