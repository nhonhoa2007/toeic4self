# Vận hành bản thử Part 5

**Giữ kín đến khi có quyết định mở.** Các lệnh dưới đây dành cho máy Linux riêng, từ thư mục gốc dự án. Compose chỉ chuyển tiếp web qua 127.0.0.1:3000. Mẫu Nginx cũng nghe loopback. Không cài proxy, cron hay cấp tên miền chỉ để chạy kiểm thử. Không dùng dữ liệu thật trong CI.

## Kiểm tra trước khi bàn giao

Dùng Docker Engine đã cập nhật, Compose có `--wait`, `!override` và BuildKit, Bash, GNU coreutils/findutils, curl, OpenSSL, tar, awk, diff, Node 24 và pnpm theo package.json. Giữ tường lửa chặn truy cập từ máy khác tới 3000 và 5432, kể cả mạng LAN. Tách máy, khóa, thư mục, project và volume thử khỏi production. Không chạy lệnh vận hành trên máy chia sẻ với người không được cấp quyền Docker.

~~~bash
pnpm lint && pnpm typecheck && pnpm test
pnpm test:db && pnpm test:ops
pnpm exec playwright install chromium --only-shell
CI=1 COHORT=closed ANALYTICS_ENABLED=1 DATABASE_URL=postgresql://127.0.0.1:1/unused pnpm test:e2e --workers=2
pnpm build
bash tests/infra-proxy.sh
bash tests/infra-recovery.sh --images
pnpm test:release
~~~

CI được cấu hình chạy các bước này khi push hoặc tạo pull request, chỉ có quyền đọc, không phát hành image hay triển khai. Kết quả chạy cục bộ gần nhất ở [biên bản ngày 16/12/2026](kiem-tra-phat-hanh.md); không suy ra GitHub Actions đã chạy từ cấu hình workflow. Chạy riêng `bash tests/infra-recovery.sh` để thử DB không cần build web. Script tạo hai project ngẫu nhiên, kiểm tra quyền, ghi dữ liệu giả vào cả năm bảng, khôi phục, so số dòng và băm nội dung từng bảng, thử ghi tiếp bằng role web và chặn bản sao hỏng rồi dọn đúng hai project đó. Với `--images` script còn dựng image, chạy migrate và purge, thử web không có release ở mạng cô lập. Test proxy dùng chứng chỉ tạm cho `nhonhoadev.id.vn` và `nginx -t` trong container không nối mạng. Không cần DNS hay chứng chỉ thật. Chỉ thử quy tắc cảnh báo bằng `bash tests/infra-proxy.sh --metrics-only`.

Hai bài kiểm tra dữ liệu cần PostgreSQL cục bộ có `pg_config`, `initdb`, `pg_ctl` và `psql`. Chạy bằng tài khoản thường. Mỗi lệnh tạo một cụm tạm chỉ dùng socket riêng.

Trong `pnpm test:release`, Nginx dùng chung loopback với web thử. Lệnh đọc tên miền từ `.env.production.example`, tạo chứng chỉ tạm và trỏ riêng yêu cầu HTTPS tới 127.0.0.1. Bài thử kiểm tra trang 01, liên kết chính tắc, tiêu đề HTTP và đường dẫn nội bộ. Phép đo tải chạy trực tiếp vào web qua HTTP cục bộ. Cần kiểm tra riêng DNS, chứng chỉ thật và độ trễ qua mạng khi có máy chủ đích.

## Chuẩn bị máy vận hành

1. Đặt mã đáng tin cậy tại `/opt/toeic4self`. Chỉ người trực được đổi mã, cron và tệp phát hành. Tạo `/etc/toeic4self/production.env` từ [.env.production.example](../.env.production.example) ngoài repo với quyền 0600. Dùng bốn lần `openssl rand -hex 32` riêng cho POSTGRES_PASSWORD, OPS_PASSWORD, APP_PASSWORD, REVIEW_SECRET. Hai mật khẩu trong URL phải an toàn cho URL. Khóa ký tối thiểu 32 ký tự, giữ ổn định qua các lần nâng cấp để lịch ôn cũ còn hiệu lực. Lưu khóa dự phòng có mã hóa, tách khỏi dữ liệu. Không in kết quả Compose config chứa giá trị thật.
2. Giữ `SITE_URL=https://nhonhoadev.id.vn` như mẫu. Điền CONTACT_EMAIL là hộp thư có người trực, IMAGE_TAG là mã bản dựng duy nhất chưa dùng. Ban đầu giữ COHORT=internal, ANALYTICS_ENABLED=0, ANKI_ENABLED=0, DISABLED_CARD_IDS trống. Chỉ đổi sang closed hoặc public theo quyết định riêng. Việc bật đo cần có đồng ý của người học. Dùng mạng riêng hoặc kiểm soát truy cập cho thử kín vì COHORT và noindex không giới hạn người truy cập.
3. Chỉ nhận tệp đã qua duyệt độc lập và đối chiếu SHA-256 với hồ sơ phát hành tin cậy. Chạy `pnpm content:release verify "$RELEASE_FILE"` trên máy đóng gói. Lưu từng bản bất biến ngoài repo. Trên máy vận hành, tạo thư mục `releases` được giới hạn quyền, đặt bản đã kiểm tra vào `releases/active.json` với quyền đọc cho UID 1000 trong container, chẳng hạn chủ sở hữu root, nhóm 1000, mode 0440. Không cho UID chạy web ghi vào tệp. Thiếu tệp thì Compose từ chối khởi động web. Nội dung sai hoặc thiếu khóa sẽ không dùng nháp thay thế.
4. Dùng script dưới đây để tách project `toeic4self-production` khỏi compose.yaml và .env phát triển. Nếu đổi vị trí tệp cấu hình, đặt INFRA_ENV_FILE bằng đường dẫn tuyệt đối cho cả shell và cron. Không đặt INFRA_PROJECT khi vận hành bình thường trừ khi đã chuyển sang project khôi phục.

~~~bash
scripts/infra-compose.sh --profile ops config --quiet
scripts/infra-compose.sh --profile ops build web ops
scripts/infra-compose.sh up -d --wait db
# Với DB đã có dữ liệu, sao lưu trước khi nâng lược đồ.
scripts/infra-migrate.sh
scripts/infra-maintenance.sh purge
scripts/infra-maintenance.sh backup
scripts/infra-compose.sh up -d --no-build --wait web
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS http://127.0.0.1:3000/api/ready
~~~

PostgreSQL 16 dùng volume participation riêng, mạng nội bộ và không xuất cổng. Init chỉ tạo role khi volume trống. Đổi mật khẩu cần cập nhật role tương ứng trong DB, tệp cấu hình và tạo lại container sử dụng chúng. Web chạy dưới tài khoản node, chỉ đọc hệ thống tệp ngoài /tmp, chỉ gắn một tệp release. Không đưa .env, nháp, nguồn thô, SQL, bản sao hay khóa vào image web. Giữ cả hai image theo mã bản dựng và lưu ID/digest đã thử để quay lại. Tag nền có thể thay đổi, kiểm tra lại sau mỗi lần dựng.

**Dùng `scripts/infra-migrate.sh` mỗi lần nâng cấp.** Script chạy tương đương `pnpm ops migrate` bằng image ops rồi cấp quyền tối thiểu cho learner_api theo [access.sql](../deploy/database/access.sql). Chỉ chạy migrate sẽ thiếu quyền cho web. Không dùng Prisma db push hoặc nhập kho từ ở DB này. Chỉ người phụ trách chạy `scripts/infra-compose.sh run --rm --no-deps -T ops issues` hoặc thay issues bằng report. Không chia sẻ báo cáo thô, log hay giá trị biến môi trường. Người có quyền Docker có thể đọc bí mật của container.

**Nâng cấp bản 16/12/2026:** chạy lại migration trên DB hiện có bằng image ops mới để thay khung nhìn `participation.outcomes`. Cách tính mới lấy lần B đầu tiên của cùng trình duyệt/nhóm/bài/phiên bản/thẻ, tránh tính B đã gặp là ngữ cảnh mới sau một lần sai A về sau. `pnpm test:ops` đã xác nhận migration chạy hai lần và ca A đoán đúng → B → A sai → B lặp trả `missed=1, tried=0, reused=0`. Sao lưu trước nâng cấp; chỉ thay image web không cập nhật SQL. Các bước bàn giao này chưa được chạy trên DB vận hành thật.

## HTTPS và theo dõi

Dùng [mẫu Nginx](../deploy/nginx.conf) trong khối http trên cùng máy. Tên miền `nhonhoadev.id.vn` trong `server_name` và điều kiện Host phải khớp với SITE_URL. Khi được phép vận hành, cấu hình chứng chỉ, khóa và gia hạn tự động, kiểm tra quyền đọc khóa và log. Giữ loopback, chạy `nginx -t` rồi nạp lại cấu hình trên máy thử được phép. Đặt `DOMAIN=nhonhoadev.id.vn` rồi kiểm tra qua `curl --noproxy '*' --resolve "$DOMAIN:443:127.0.0.1" -I "https://$DOMAIN/"`. Kiểm tra chứng chỉ, HSTS, CSP, chống nhúng, không gửi referrer và không có X-Powered-By. CSP cho phép script và style inline để Next hoạt động, chưa có nonce. Chỉ thay địa chỉ lắng nghe HTTPS sau phê duyệt riêng, giữ cổng ứng dụng kín. Mẫu giả định kết nối trực tiếp tới Nginx, đặt lại Host và xóa thông tin IP chuyển tiếp. Giới hạn 8 KiB mỗi body, 10 yêu cầu API/giây/IP với burst 30 và 30 yêu cầu web/giây/IP với burst 60, vượt ngưỡng trả 429. Thử riêng lớp học dùng chung IP, không tắt giới hạn để đạt kiểm thử tải.

Giữ nguyên Host và đặt một giá trị `X-Forwarded-Proto` duy nhất là `http` hoặc `https` như mẫu proxy. Bộ đọc JSON của API kiểm tra Origin với Host/giao thức đó, chặn Origin khác nguồn, Origin không hợp lệ và `Sec-Fetch-Site: cross-site`; `X-Forwarded-Host` không cấp quyền cho Origin. API vẫn tự giới hạn JSON ở 2.048 byte khi đọc luồng, kể cả khi `Content-Length` khai báo sai; giới hạn body 8 KiB của Nginx không thay bước kiểm tra này.

- Health kiểm tra tiến trình. Ready chỉ trả 200 khi có bài được phát hành, khóa ký và DB truy vấn được lược đồ, giới hạn chờ 3 giây. Ready trả 503 khi chưa đủ, bị chặn ở proxy. Kiểm tra thủ công sau mỗi thay đổi vì trạng thái healthy của Docker chỉ dựa vào health.
- Log truy cập chỉ gồm thời điểm, mã HTTP, thời gian và nhóm đường dẫn. Không ghi IP, query, body, cookie, token, câu hỏi hay định danh trình duyệt. Hạn chế quyền log lỗi, tránh debug, xoay log Nginx hằng ngày và giữ tối đa 7 ngày. Docker giới hạn 3 tệp 10 MiB mỗi dịch vụ. Đặt METRICS_LOG và sửa đường dẫn ổ Docker trong script nếu máy dùng vị trí khác.
- Cài [mẫu cron](../deploy/crontab.example) vào crontab riêng của tài khoản vận hành sau khi thay MAILTO rỗng bằng địa chỉ trực thật, cấu hình chuyển thư và xác minh nhận được thư thử. Máy phải có quyền chạy Docker, đọc log, ghi vào thư mục sao lưu 0700 trên đĩa mã hóa và chạy theo giờ Việt Nam. Dùng đường dẫn tuyệt đối. Đặt lịch dọn mỗi giờ, sao lưu 00:20 và 12:20, kiểm tra mỗi 5 phút. Nếu chưa có dịch vụ thư, chuyển stderr và mã lỗi vào hệ thống cảnh báo nội bộ. Không coi cấu hình mẫu là cảnh báo đang hoạt động.
- Monitor cảnh báo khi health hoặc ready lỗi, bất kỳ 5xx lúc chấm, tổng lỗi 5xx từ 1%, trên 5% lượt chấm mất ít nhất 1 giây, từ 10 phản hồi 429 trong 5 phút, đĩa từ 85%, thiếu bản sao 14 giờ hoặc không dọn thành công 2 giờ. Monitor chỉ tính thư mục sao lưu có tên UTC, có đủ ba tệp khác rỗng và SHA256SUMS còn mới. Bước khôi phục kiểm tra mã băm. Thử trên máy cách ly với METRICS_LOG trỏ tới log thử rồi kiểm tra cả cảnh báo và phục hồi. Bổ sung kiểm tra độc lập ngoài máy cho HTTPS, hạn chứng chỉ, tuổi bản sao ngoài máy và cron ngừng chạy. Cron nội bộ không báo được khi máy tắt. Bộ đếm chỉ đọc log hiện tại nên có thể thiếu một phần cửa sổ lúc xoay tệp.

## Sao lưu và khôi phục

Mục tiêu phục hồi trong 4 giờ và mất tối đa 24 giờ dữ liệu máy chủ. Ghi thời điểm bắt đầu, tuổi bản sao, kết quả kiểm tra và thời gian mở lại. Tính cả thời gian lấy lại khóa và dữ liệu từ nơi lưu dự phòng. Chạy thử định kỳ và trước khi đổi DB. Sao lưu chỉ gồm schema participation, không chứa lịch IndexedDB của người học, cấu hình, role hay nội dung. Lưu riêng hồ sơ duyệt, release, khóa và image tương thích.

`scripts/infra-backup.sh` ghi một thư mục UTC vào `/var/backups/toeic4self` hoặc BACKUP_DIR. Số dòng và pg_dump dùng chung snapshot. SHA256SUMS kiểm tra hỏng tệp, không chứng minh nguồn gốc. Chỉ dùng bản tin cậy. Tác vụ backup trong cron dọn bản cục bộ đủ 7 ngày sau khi tạo bản mới thành công. Cấu hình sao chép **có mã hóa sang máy khác** sau mỗi lần sao lưu, kiểm soát truy cập, theo dõi kết quả và áp dụng cùng thời hạn cho bản ngoài máy. Script không tự gửi dữ liệu ra ngoài. Theo dõi thư mục .pending nếu tiến trình bị ngắt. Dọn sự kiện chi tiết sau 30 ngày bằng purge, kiểm tra thời hạn riêng của các bản sao trong thông báo dữ liệu.

~~~bash
# Chọn thư mục bản sao đã đối chiếu từ kho dự phòng.
restored=$(scripts/infra-restore.sh "$ARCHIVE") || exit 1
printf '%s\n' "$restored"
INFRA_PROJECT="$restored" scripts/infra-compose.sh run --rm --no-deps -T ops report
~~~

Restore luôn sinh project toeic-restore mới, volume riêng, không khởi chạy web. Script kiểm tra mã băm, nạp một giao dịch, cấp lại quyền rồi đối chiếu số dòng từng bảng. Nếu hỏng, xem tên project đã in trên stderr và giữ kín để chẩn đoán. So báo cáo, lỗi mở và phiên bản với sổ trực. **Trước khi phục vụ**, đối chiếu các yêu cầu xóa sau mốc sao lưu. Nếu không xác định được sự kiện nào phải xóa, loại bỏ toàn bộ sự kiện chi tiết đã phục hồi trong DB tách biệt theo quyết định của người chịu trách nhiệm, ghi rõ mất dữ liệu đo. Không phục vụ lại dữ liệu đã xóa. Chạy migrate và purge với INFRA_PROJECT trỏ đúng project vừa khôi phục, kiểm tra quyền và thử lại các ca học.

Khi được phép chuyển DB, chặn lưu lượng, tạm ngừng cron cũ, dừng web cũ bằng `scripts/infra-compose.sh stop web` và giữ nguyên volume cũ. Đặt INFRA_PROJECT mới **trong môi trường shell và crontab**, dùng cùng image và release đã kiểm tra, chạy lại bước khởi động web, probes và backup. Ghi lại project đang dùng để không kết nối nhầm lần sau. Nếu chỉ diễn tập, kiểm tra tên project ngẫu nhiên, danh sách container và volume, rồi dừng và dọn riêng project thử. Không xóa volume đang vận hành.

## Quay lại và xử lý sự cố

- Nếu nghi sai đáp án hoặc quyền, đặt DISABLED_CARD_IDS thành danh sách ID cách nhau bằng dấu phẩy và ANKI_ENABLED=0. Tạo lại web, kiểm tra cả bài chứa thẻ đã ẩn, các bài còn lại vẫn đủ 5 câu, tải Anki đã dừng. Giao người duyệt xử lý trong 24 giờ.
- Nếu mất lượt nộp, lộ dữ liệu hay chấm sai diện rộng, dừng web ngay, giữ bằng chứng đã hạn chế truy cập, thông báo người trực, xác định thời điểm và phạm vi. Khi cần, tắt đo, đổi khóa bị lộ và đánh giá tác động tới lịch ôn. Không ghi đè DB để quay lại mã cũ.
- Quay lại bằng cách chọn IMAGE_TAG trước đó, đối chiếu khả năng tương thích lược đồ, xác minh bản nội dung tốt trước đó rồi thay active.json bằng đổi tên nguyên tử trên cùng ổ. Chạy `scripts/infra-compose.sh up -d --no-deps --no-build --force-recreate --wait web` kể cả khi chỉ đổi tệp hoặc cấu hình, vì bind mount tệp có thể vẫn trỏ inode cũ. Không build lại tag cũ. Nếu lược đồ không tương thích, dùng quy trình khôi phục riêng và đối chiếu các thay đổi sau backup.
- Chỉ mở lại sau khi probes, hành trình A/B, xóa dữ liệu và kiểm tra tải đạt trên bản thử cô lập. Chạy `pnpm test:production` ở máy thử có đủ 10 bài đã kiểm tra, SMOKE_PORT mặc định 3000. Yêu cầu 20 phiên, 100 lượt chấm, không mất bài nộp, dưới 1% lỗi máy chủ và p95 dưới 1 giây. Ghi nguyên nhân, phiên bản, mức ảnh hưởng, cách khắc phục, người quyết định, thời điểm và thông báo phù hợp.

## Ngân sách và quyết định mở

Theo [kế hoạch mục 4–8](../Ke-hoach-12-tuan.md), giả định tối đa 500.000 đồng/tháng cho máy chủ, DB và giám sát. Tính cả lưu trữ, truyền dữ liệu và sao lưu. Cấu hình cảnh báo tại nhà cung cấp ở 350.000 đồng (70%, kiểm tra tăng trưởng) và 450.000 đồng (90%, ngừng mở rộng, rà lại hạn mức). Đặt trần cứng khi có, giữ khả năng sao lưu và khôi phục, tránh AI tính phí trong buổi học. Đây là dự toán, chưa có báo giá hoặc cảnh báo tài khoản được thiết lập.

Trước khi mở, đối chiếu toàn bộ mục 7, gồm quyền nội dung, học thật, trải nghiệm, riêng tư, Anki, người trực, liên hệ, cảnh báo và phục hồi. Ghi kết quả, phiên bản, người quyết định và giờ mở hoặc ngày đánh giá lại. Trong 72 giờ đầu kiểm tra hằng ngày lỗi chấm, phản hồi, đo lường, sao lưu và chi phí, sau đó ít nhất hai lần mỗi tuần. Không quảng bá hoặc mở công khai chỉ vì CI đạt.
