# Chạm Từ · Luyện từ vựng Anh–Việt qua câu Part 5

Bản thử nội bộ có **10 chủ đề, 100 thẻ và 50 cặp câu Part 5**. Mỗi bài có 10 thẻ, 5 câu luyện A và 5 câu ôn B. **Cả 10 bài phiên bản 2 đang chờ người duyệt Anh–Việt độc lập.** Xem [nguồn và bảng kiểm](docs/content.md), [kết quả rà soát v2](docs/content-review-v2.md) và [điều kiện mở beta](Ke-hoach-12-tuan.md).

[Trạng thái 23 việc](docs/tien-do-12-tuan.md) phân biệt phần kỹ thuật đã có với việc còn chờ người duyệt, người học và máy chủ đích. [Biên bản tích hợp cuối ngày 16/12/2026](docs/kiem-tra-phat-hanh.md) ghi bản sửa, lệnh kiểm tra, kết quả và bước migration cần chạy khi nâng cấp DB.

Đợt tích hợp 2 đạt **92/92 ca Vitest**, build và diễn tập phát hành; [ba engine trình duyệt](docs/browser-compatibility.md) đạt **111/111 ca** và [Anki native](docs/anki-validation.md) đạt **12 nhóm kiểm tra** trên collection TEST. Kiểm tra headless/khung nhìn cảm ứng chưa thay điện thoại thật; Anki native chưa thay nghiệm thu Desktop tương tác trên bộ đã duyệt.

## Học thử trên máy

Dùng Node.js 24 và pnpm 10.33.2 như trong CI và Docker. Nếu pnpm chưa có, chạy `corepack enable` trên bản Node có Corepack, rồi `corepack pnpm --version` để kiểm tra phiên bản khai báo trong `package.json`. Chạy từ thư mục chứa `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Mở [trang học](http://127.0.0.1:3000), [bài 01](http://127.0.0.1:3000/bai/01) hoặc [hướng dẫn và quyền riêng tư](http://127.0.0.1:3000/huong-dan). Next.js đọc `content/lessons.json` ở máy chủ. Học nháp không cần tài khoản, tệp `.env` hay PostgreSQL. Hãy gỡ hẳn biến `CONTENT_RELEASE_PATH` khi dùng nháp. Chỉ dùng địa chỉ loopback, không chuyển tiếp cổng hay đưa máy nháp qua proxy.

Trình duyệt lưu lượt làm, sổ lỗi và lịch ôn trong IndexedDB theo giao thức, tên máy và cổng. Dùng lại cùng địa chỉ và hồ sơ trình duyệt để ôn. Khi sai hoặc đánh dấu đoán ở A, bạn sẽ gặp câu B vào ngày mai theo giờ Việt Nam. Ôn đúng và chắc chắn thì hẹn sau 3 ngày, rồi 7 ngày. Sai hoặc đoán thì ôn lại ngày hôm sau. Xóa dữ liệu trang có thể làm mất tiến độ.

Báo lỗi và đo lường dùng PostgreSQL riêng. Đo lường mặc định tắt và cần sự đồng ý của người học. Xem [cấu hình, báo cáo và xóa dữ liệu](docs/operations-data.md).

## Chuẩn bị duyệt và phát hành

1. Trên máy biên tập, chạy `pnpm content:review v2` nếu chưa có thư mục `releases/v2/`. Bộ v2 hiện có đã được kiểm chỉ đọc, vẫn khớp ứng viên và cả 10 quyết định còn pending; không tạo lại hay ghi đè. Dùng `pnpm content:release status releases/v2/duyet.json` để kiểm chỉ đọc: **2** là còn chờ, **0** khi đủ phê duyệt hợp lệ, **1** khi phiếu/nguồn sai hoặc cũ. Xác nhận người duyệt Anh–Việt độc lập và lịch nhận bài, rồi giao riêng `01-de.md` theo [mẫu bàn giao và bằng chứng riêng](docs/content.md#bàn-giao-cho-người-duyệt); chỉ giao đối chiếu sau khi người duyệt chốt đủ 100 lựa chọn.
2. Sau khi đủ 10 quyết định hợp lệ, dùng `content:release build` và `content:release verify` theo hướng dẫn. Máy chủ cần đường dẫn tuyệt đối `CONTENT_RELEASE_PATH` và khóa `REVIEW_SECRET` tối thiểu 32 ký tự. Khi có cấu hình đường dẫn mà bản phát hành không dùng được, máy chủ ngừng phục vụ bài.
3. Giữ `ANKI_ENABLED=0` đến khi [thử nhập và cập nhật trên Anki Desktop](docs/anki.md) đạt và được phép mở tải. Đặt `DISABLED_CARD_IDS` để ẩn toàn bộ bài chứa thẻ lỗi và dừng tải TSV. Xem [chuyển bản và quay lại](docs/release.md) cùng [hướng dẫn vận hành](docs/deployment.md).

Chưa nhận được xác nhận người duyệt/lịch duyệt, nhóm học thử và lịch điện thoại thật, máy chủ/người trực hoặc hộp thư hỗ trợ. [Handoff cụ thể](docs/kiem-tra-phat-hanh.md#đầu-vào-thật-còn-thiếu-và-bước-bàn-giao-ngay) liên kết tới phiếu duyệt riêng, mẫu Anki Desktop và quy trình vận hành để tiếp tục khi có các đầu vào đó; chưa có phê duyệt nội dung thật, triển khai hay mở beta.

## API học tập

[Hợp đồng TypeScript](src/lib/contracts.ts) mô tả dữ liệu. Dùng `Content-Type: application/json` cho POST. Lấy mã câu và phiên bản từ API của bản đang học.

| Yêu cầu | Kết quả |
| --- | --- |
| `GET /api/lessons` | Các bài đang mở kèm phiên bản và thẻ, không kèm cặp câu |
| `GET /api/practice?lessonId=01` | Năm câu A, mỗi câu chỉ có mã, đề và bốn lựa chọn |
| `POST /api/grade` với `questionId`, `selectedIndex` (0–3), `guessed`, `version` và khi chấm B thêm `reviewToken` | Chỉ số đúng, bốn lời giải, mã thẻ và mã hẹn nếu cần ôn tiếp trên bản phát hành. Tiêu đề `X-Answer-Correct` cho biết đúng/sai |
| `POST /api/review` với `cardId` và `reviewToken` | Một câu B chưa kèm đáp án hay lời giải |
| `GET /api/deck` | TSV UTF-8 gồm 100 dòng, 9 cột khi được mở tải |

Trên bản phát hành, dùng cùng mã hẹn đã đến hạn khi lấy và chấm B. Bản nháp cục bộ cho phép thử B chỉ với mã thẻ và chấm B không cần mã hẹn. Giữ mã hẹn ngoài URL và nhật ký. Không chép tệp bài vào `public` hoặc nhập vào mã chạy trong trình duyệt.

Các API trên trả lỗi dạng `{"error":"…"}`. Đầu vào sai trả 400, nháp bị chặn hoặc lịch ôn không hợp lệ trả 403, mã không tìm thấy hoặc tải chưa mở trả 404, sai phương thức trả 405, phiên bản gửi lên không khớp trả 409. Khi đổi bản, mã câu cũ có thể trả 404. Hãy tải lại bài. Tệp phát hành không dùng được hoặc mọi bài đều bị ẩn trả 503.

## Kiểm tra

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium --only-shell
pnpm test:e2e
pnpm build
```

Playwright tự chạy máy chủ ở cổng 3100. Nếu đã chạy `pnpm dev` trong cùng thư mục, dùng `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 pnpm test:e2e`. Sau khi build, `pnpm start` mặc định chặn học nháp (API trả 403). Chỉ dùng `LOCAL_DRAFTS=1 pnpm start` trên máy riêng có tệp nháp. `GET /api/health` kiểm tra tiến trình. `GET /api/ready` còn cần bản phát hành có bài đang mở, khóa ký và kết nối tới lược đồ PostgreSQL của dịch vụ.

Xem [diễn tập bằng dữ liệu tổng hợp](docs/release.md) để kiểm tra riêng API hoặc chạy `pnpm test:release` với Docker. Lệnh `pnpm test:production` kiểm tra tải trên bản sao đang chạy ở loopback, đủ 10 bài phát hành. Dùng `pnpm test:ops` cho [kiểm thử dữ liệu tự nguyện](docs/operations-data.md).

## Xem trước và nhập từ vựng

`pnpm vocab:preview` chỉ đọc tệp nguồn `vocabulary-en-vi-tsl12.json` và bảng ở mục 3 trong kế hoạch. Lệnh kiểm tra mã, thứ hạng, nguồn và giấy phép trước khi liệt kê 100 ID được chọn từ 1.250 mục. Dấu ★ chỉ từ trọng tâm. Trong 100 mục đã chọn, bản nguồn 1.0.0 có 80 bản nháp và 20 mục chỉ có từ gốc và thứ hạng. Cả 20 mục này đã có nội dung trong `content/lessons.json`. So khớp từ gốc có dấu để phân biệt *résumé* và *resume*.

Để thử nhập trên PostgreSQL riêng, dùng Docker Compose với tệp `.env` cục bộ. Nếu đã có `.env`, kiểm tra `DATABASE_URL` trỏ đúng kho thử trước khi chạy. Mật khẩu mẫu chỉ dành cho máy cá nhân.

```sh
cp -n .env.example .env
docker compose up -d --wait db
pnpm db:push
pnpm vocab:import
pnpm vocab:import
docker compose down
```

Prisma áp dụng lược đồ trên PostgreSQL ở cổng 54329. Lệnh nhập dùng `pg` và một giao dịch. `SourceSnapshot` giữ thông tin ghi công, nguồn, thay đổi và mã băm. `VocabularyEntry` lưu từng bản ghi gốc theo phiên bản và ID. `PlannedCard` giữ bài, vị trí và vai trò của từ. Chạy lại cùng phiên bản và cùng dữ liệu sẽ bỏ qua. Nếu nguồn hoặc danh sách chọn thay đổi, cần phiên bản mới. `CardRevision` dành riêng cho bản biên tập, lệnh nhập không cập nhật hay xóa các bản này. Dừng Compose vẫn giữ dữ liệu trong volume. Nhập kho từ không thay đổi các bài thử và không xuất bản nội dung.

Có thể chạy `pnpm test:db` trên Linux với Bash, `initdb`, `pg_ctl` và `psql` trong PATH, bằng tài khoản thường. Lệnh tạo một cụm PostgreSQL tạm chỉ dùng socket riêng, nhập hai lần, đối chiếu số lượng và bản sửa thử rồi dừng và dọn cụm. Không cần Docker hoặc kết nối đến kho đang sử dụng.

TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.
