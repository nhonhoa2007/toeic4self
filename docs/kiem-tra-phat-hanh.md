# Biên bản tích hợp đợt 2 · 16/12/2026

**Các kiểm tra kỹ thuật tích hợp đã đạt; giữ bản thử nội bộ.** Phạm vi mã hiện tại có 10 bài, 100 thẻ và 50 cặp Part 5. Cả 10 bài thật v2 còn chờ duyệt Anh–Việt độc lập. Chưa có quyết định mở beta, triển khai thật, nghiên cứu người học thật hoặc nghiệm thu tương tác Qt trên Anki Desktop với nội dung đã duyệt. Phần importer/scheduler/render native của Anki đã có bằng chứng TEST riêng. Xem [trạng thái 23 việc](tien-do-12-tuan.md) và [điều kiện mở](../Ke-hoach-12-tuan.md#7-quyết-định-mở-beta-và-vận-hành).

## Môi trường và phạm vi

Đợt tích hợp **thứ hai** chạy ngày **16/12/2026**, giờ Việt Nam, sau khi các worker tương thích trình duyệt, quy trình duyệt và Anki đã kết thúc; Next dev/Playwright đều dừng. Sau khi `pnpm test` kết thúc lúc khoảng 20:11, đã kiểm tra lại: Node **26.8.1** (`node --version`), pnpm **10.33.2** và Next.js **16.5.1**; Vitest ở lượt chạy cuối là **4.1.12**. PostgreSQL cục bộ **18.7** được xác nhận trong đợt DB trước đó. Docker client **29.10.1**, Engine **27.5.1**, Compose **5.8.1** được xác nhận trong cùng đợt kiểm tra trước đó. Dockerfile và CI chọn Node **24**; diễn tập Docker dùng PostgreSQL **16**. Giữ Node 24 làm cấu hình chuẩn khi dựng lại.

Hai bài kiểm tra DB dùng cụm tạm có socket riêng, từ chối TCP và tự dọn. Diễn tập Docker dùng tên project/volume ngẫu nhiên và cổng loopback ngẫu nhiên, dữ liệu tổng hợp có nhãn TEST và chứng chỉ tự ký tạm; không sửa DNS, TLS thật hoặc dịch vụ đang triển khai. Các container, volume và image thử được dọn sau diễn tập. Cấu hình mặc định thật giữ `ANKI_ENABLED=0`; chỉ bản TEST cách ly bật tải để kiểm tra TSV.

## Bản sửa đã tích hợp

- Sau khi chấm B, có thể mở đối chiếu câu A/B cùng lựa chọn, đáp án và lời giải tiếng Việt. So sánh chỉ được trả sau khi chấm B hợp lệ, kể cả trả lời B sai; không xuất hiện trong dữ liệu lấy câu A/B hoặc khi B bị từ chối.
- Hàng đợi đến hạn ưu tiên câu B chưa từng trả lời, sau đó theo ngày đến hạn và ID ổn định. Sổ lỗi, tiến độ và số bài đến hạn cập nhật khi tab khác ghi dữ liệu; cơ chế xóa tiến độ vẫn chặn kết quả nộp đến muộn.
- Khi một tab chủ động đồng ý đo lại sau rút đồng ý/xóa, các tab khác có thể nhận trạng thái đồng ý mới. Nếu không lưu được trạng thái rút đồng ý, chặn gửi trong bộ nhớ vẫn có hiệu lực và hủy yêu cầu đang chờ.
- Phiên A đúng hết có đường sang bài tiếp theo, không tạo sổ lỗi hay lịch ôn giả. Có thông báo giới hạn dữ liệu theo thiết bị/trình duyệt và cách xóa trước lúc nộp bài.
- Bộ đọc JSON dùng chung giới hạn luồng ở **2.048 byte UTF-8**, kể cả `Content-Length` khai báo sai; trả lỗi kiểm soát cho JSON/UTF-8/luồng không hợp lệ. Chặn Origin khác nguồn hoặc không hợp lệ và `Sec-Fetch-Site: cross-site`; vẫn nhận máy khách trực tiếp không gửi Origin và proxy HTTPS giữ đúng Host/giao thức.
- Khung nhìn SQL chọn **lần B đầu tiên** trong cùng trình duyệt/nhóm/bài/phiên bản/thẻ. Lần B đã gặp trước một lần sai A về sau không được đếm lại thành thử ngữ cảnh mới; các điều kiện đủ ngày và cửa sổ ngày Việt Nam 1–7 được giữ.
- Diễn tập phục hồi đã được tăng độ phủ: cả năm bảng có dữ liệu, so số dòng và băm nội dung, giữ trạng thái lỗi và kiểm tra quyền ghi sau restore.
- Đã sửa race khi rời bài luyện sang Đến hạn trong lúc còn tải A: dùng AbortController để hủy yêu cầu và bỏ phản hồi cũ, không để A về muộn che câu B hoặc đưa người học trở lại bài luyện. Ca hồi quy đã thất bại trước sửa và qua trên cả ba engine sau sửa.
- Có lệnh chỉ đọc `content:release status [duyet.json]` để kiểm tra sẵn sàng duyệt theo cùng schema/gate của build; việc tách renderer của review-pack giữ nguyên byte đầu ra và cơ chế từ chối ghi đè.
- Có kiểm tra native Anki tái lập bằng collection TEST mới, không mở GUI/profile hiện có; nhập lại và cập nhật nghĩa giữ nguyên scheduling/revlog.

## Kết quả chạy trực tiếp trên mã cuối đợt 2

Các lệnh dưới đây chạy sau khi toàn bộ thay đổi nguồn đợt 2 kết thúc. Các kiểm tra mã/build/release đều trả mã **0**; status trả **2** đúng trạng thái đang chờ. Không chạy lại các bộ browser, DB/operations, Anki hoặc restore đã có bằng chứng tương ứng.

| Lệnh | Bằng chứng |
| --- | --- |
| `pnpm lint` | ESLint toàn kho đạt, không có chẩn đoán. |
| `pnpm typecheck` | `tsc --noEmit` đạt. |
| `pnpm test` | **12/12 tệp, 92/92 ca Vitest** đạt; bắt đầu **20:11:13 +07:00**, thời lượng **3,21 giây**. Bao gồm các ca review-status/review-pack mới cùng API, participation, phát hành, học/ôn, lịch, IndexedDB và 6 ca probe. |
| `pnpm build` | Next.js **16.5.1** build trên host đạt cả biên dịch, TypeScript và tạo trang. Không chạy đồng thời Next dev/Playwright hoặc build khác. |
| `pnpm test:release` | Dựng image web/ops từ mã cuối, chạy migration và cấp quyền trên PostgreSQL 16 riêng. Đạt **10 trang, 10 ảnh, 100 dòng TSV × 9 cột** với nội dung TEST. Chromium 360 px hoàn tất 5 câu A, có mã hẹn, chặn B sớm, báo lỗi, ghi 9 sự kiện tự nguyện rồi xóa. DB sau xóa: **0 sự kiện, 1 dấu xóa, 1 báo lỗi**. Project/volume/container/image thử được dọn. |
| HTTPS trong `pnpm test:release` | Đạt trang 01/canonical, HSTS, CSP, chống nhúng, referrer, không X-Powered-By; ready bị chặn ở proxy. Chỉ dùng chứng chỉ tạm cho `nhonhoadev.id.vn` và loopback trong container web. |
| `pnpm test:production` do release drill gọi | **20/20 phiên, 100/100 lượt chấm, 0 lỗi máy chủ/140 yêu cầu, p95 chấm 67,76 ms** (67,756582 ms trước làm tròn). Đo HTTP trực tiếp vào web thử ở loopback; chưa đo qua Internet hoặc máy chủ đích. |
| `pnpm content:release status` | Mã **2**, `ready=false`, đủ 10 bài v2 `pending`, `errors=[]`. pnpm in ELIFECYCLE vì mã khác 0; đây là kết quả chờ duyệt dự kiến, không phải lỗi kiểm thử. Lệnh không ghi phiếu hoặc kích hoạt nội dung. |

## Bằng chứng từ các worker đợt 2

### Tương thích trình duyệt

[Báo cáo browser](browser-compatibility.md) ghi lượt cuối trên mã đã sửa race: **111/111 ca, không bỏ qua**, gồm **37 Chromium 160.0.8195.19, 37 Firefox 162.0 và 37 WebKit 27.2**, Playwright **1.66.0**, headless trên Linux. Lệnh đã chạy:

~~~sh
ANALYTICS_ENABLED=1 COHORT=closed DATABASE_URL=postgresql://127.0.0.1:1/browser_test pnpm test:e2e --project=chromium --project=firefox --project=webkit --workers=4
~~~

Mặc định vẫn chỉ chọn Chromium; Firefox/WebKit chạy khi truyền `--project`. Đây là engine desktop thật với khung nhìn/touch/múi giờ mô phỏng 360 × 800 và 1440 × 900, **chưa phải Safari iPhone hay trình duyệt Android trên thiết bị thật**. Các hành trình dùng nháp loopback; yêu cầu analytics được chặn/mô phỏng và URL DB cố ý không kết nối được. Không dùng 111 ca này để kết luận lưu/xóa PostgreSQL production. Phần DB thực được thử riêng trong release drill và operations.

WebKit trên Arch cần thư viện ABI tương ứng được giải nén vào cache người dùng, đối chiếu hash với gói chính thức; không sửa thư viện hệ thống. [Báo cáo](browser-compatibility.md#chuẩn-bị-webkit-trên-máy-arch-trong-phiên-này) giữ phiên bản, hash và giới hạn tái lập. Không chạy lại các suite browser trong đợt tích hợp này vì đã có kết quả trên mã cuối. 21 ca unit tập trung của browser worker là tập con của 92 ca, không cộng thêm.

### Import và cập nhật Anki native

[Biên bản Anki](anki-validation.md) ghi hai lệnh `ANKI_TEST_KEEP=1 bash scripts/test-anki.sh` và `bash scripts/test-anki.sh` đều đạt **12 nhóm kiểm tra Python** bằng Anki **26.11, build 3bd44804**, Python **3.14.10**. Native importer nhập **100 ghi chú/100 thẻ**; nhập lại không tăng số; đảo thứ tự dòng và sửa một nghĩa chỉ cập nhật **1 ghi chú**, 99 giữ nguyên. Native scheduler tạo một dòng lịch sử thật trong collection TEST; toàn bộ card state và `revlog` giữ nguyên sau hai lần nhập và mở lại. UTF-8, ghi công, 100 mặt trước/sau qua backend renderer đều đạt.

Đây là collection mới riêng tư, không GUI/profile/tài khoản hiện có, không sync và không phê duyệt bài thật. **Chưa nghiệm thu tương tác hộp thoại Desktop/Qt và chưa dùng bộ thật đã duyệt.** Không chạy lại Anki trong lượt tích hợp cuối; không cộng 12 nhóm Python vào 92 Vitest hoặc 111 browser. `ANKI_ENABLED=0` giữ nguyên.

### Handoff duyệt nội dung

Review worker kiểm tra chỉ đọc bộ `releases/v2/`: đề giải độc lập, tài liệu đối chiếu, phiên bản và băm của cả 10 bài đều khớp ứng viên hiện tại; byte của ba tệp gốc giữ nguyên trước/sau. Đã kiểm đủ **100 câu/400 lựa chọn, 100 thẻ và 400 lời giải**; đề giải độc lập không chứa đáp án hoặc lời giải. Đợt tích hợp này không chỉnh hay tạo lại bộ v2.

Lệnh `pnpm content:release status [duyet.json]` có mã **0** khi đủ 10 phê duyệt hợp lệ khớp bản, **2** khi chỉ còn chờ/thiếu quyết định, **1** khi stale/invalid/JSON hoặc đầu vào sai; mã 1 ưu tiên nếu vừa có lỗi vừa có bài chờ. Không in danh tính/thời điểm riêng, không ghi tệp hay kích hoạt bản. `ready=true` chưa cho phép công bố. **39 ca tập trung** của review worker và trạng thái phiếu trắng v2 đã đạt theo báo cáo; các ca đó nằm trong bộ Vitest 92 ca cuối, không cộng lặp. Xem [quy trình status](release.md#1-tạo-phiếu-cho-đúng-bản) và [mẫu bàn giao riêng](content.md#bàn-giao-cho-người-duyệt).

## Bằng chứng cùng ngày từ đợt chuẩn bị

Các kết quả dưới đây là bằng chứng **đợt trước trong ngày 16/12/2026**, vẫn áp dụng cho phần setup/DB/hạ tầng tương ứng. Không chạy lại trong đợt 2 vì không có thay đổi liên quan; không trình bày như lệnh vừa chạy lại.

| Lệnh | Kết quả đã chạy ngày 16/12/2026 |
| --- | --- |
| `pnpm install --frozen-lockfile` trong thư mục tạm chỉ chứa `package.json`, `pnpm-lock.yaml` | Đạt, **520 gói**, gồm bước cài đặt Prisma/esbuild. Có cảnh báo tải chậm và thông báo Prisma về nhánh Node được hỗ trợ; mã thoát 0. Không đổi lockfile hay `node_modules` của worktree. |
| `pnpm test:db` | Đạt. Nhập hai lần vẫn có **1 nguồn, 1.250 mục, 100 thẻ, 50 từ trọng tâm, 80 mục nháp trong danh sách chọn**. Giữ bản sửa thử; chặn đổi băm cùng phiên bản và hoàn tác giao dịch lỗi. |
| `pnpm test:ops` sau sửa SQL | Đạt migration **hai lần**, suite ba kênh/D7/A-B/chống trùng/hạn mức/quyền/xóa/gộp 30 ngày/hộp lỗi. `verifyFirstBExposure` xác nhận A đoán đúng → B → A sai → B lặp cho **missed=1, tried=0, reused=0**; trước sửa đã thất bại với tried=1, reused=1. Cụm thử dừng sạch. |
| `bash tests/infra-proxy.sh` | Đạt quy tắc cảnh báo tại biên 5%, bỏ log quá cửa sổ và Nginx `-t` trong container không nối mạng. Cảnh báo 5xx là đầu vào thử có chủ ý. |
| `bash tests/infra-recovery.sh --images` | Đạt phục hồi **5 bảng có dữ liệu**, so cả số dòng và băm: 3 báo lỗi, 1 sự kiện, 1 dấu xóa, 1 hạn mức, 1 dòng gộp. Giữ confirmed/blocking, quyền role web và thử ghi sau restore; phần restore/đối chiếu mất **6 giây** trên bản sao nhỏ. Chặn dump sai băm và xác minh cảnh báo bản sao. |

Các script shell trả kết quả cả kịch bản, không có số ca riêng để cộng vào Vitest. Các con số 50 người/10 quay lại và 20 người/50 cặp của kiểm thử operations là **dữ liệu tổng hợp**. Hiệu năng và thời gian khôi phục trên máy cục bộ không xác nhận mục tiêu vận hành với dữ liệu thật. Chưa có bằng chứng chạy GitHub Actions trên máy chủ GitHub.

Liên kết tracker cũ đã được thay bằng trang trạng thái 23 việc. Không commit, đổi nhánh, triển khai hoặc công bố trong đợt bàn giao.

Kiểm tra tài liệu cuối đợt 2: `git diff --check` đạt; **79 liên kết cục bộ trong 15 tệp Markdown** đều có đích tồn tại, gồm các anchor Markdown đã liên kết tới mẫu duyệt riêng và mẫu nghiệm thu Anki. Không có lỗi kỹ thuật đang chặn các kiểm tra được giao.

## Khi nâng cấp DB vận hành

**DB đã tồn tại phải chạy lại `pnpm ops migrate` bằng mã mới** để cập nhật `participation.outcomes`, kể cả khi không thêm bảng. Với Compose, dựng image ops mới cùng IMAGE_TAG rồi dùng `scripts/infra-migrate.sh` để chạy migration và cấp lại quyền learner_api theo [quy trình nâng cấp](deployment.md#chuẩn-bị-máy-vận-hành). Chỉ thay image web không sửa khung nhìn SQL. Migration đã thử chạy hai lần trong cụm tạm; chưa chạy trên DB vận hành thật. Sao lưu trước nâng cấp và giữ Anki tắt. Xem [định nghĩa chỉ số](operations-data.md#gộp-ngày-và-đọc-báo-cáo).

## Đầu vào thật còn thiếu và bước bàn giao ngay

Câu hỏi về người duyệt, nhóm học thử, máy chủ và liên hệ đã được gửi nhưng **chưa có câu trả lời**. Cần xác nhận cụ thể người duyệt Anh–Việt độc lập cùng lịch nhận bài; người phụ trách/nhóm 10–20 người tự nguyện và lịch thử thiết bị thật; máy chủ/môi trường đích cùng người trực; hộp thư liên hệ hỗ trợ thực. Đây là đầu vào sản phẩm/vận hành, không phải lỗi kỹ thuật đang tồn tại.

- **Sau khi xác nhận người duyệt:** giao riêng `releases/v2/01-de.md` bằng [thông điệp đã soạn](content.md#bàn-giao-cho-người-duyệt). Nhận bản giải đủ 100 câu rồi mới giao `02-doi-chieu.md` và bản sao phiếu tên riêng. Dùng [mẫu bằng chứng và kiểm cuối](content.md#mẫu-bằng-chứng-và-kiểm-cuối-riêng) trong kho hạn chế truy cập; không sửa phiếu trắng gốc. Sau quyết định thực, chạy `pnpm content:release status releases/duyet-v2-review.json` trên đúng bản sao, kiểm cuối hai cặp mỗi bài và giữ pending cho phần tranh cãi.
- **Sau khi có bộ được duyệt và người thử Anki:** làm [mẫu nghiệm thu Desktop còn chờ](anki-validation.md#mẫu-nghiệm-thu-tương-tác-còn-chờ) trên hồ sơ thử mới; ghi hộp thoại ánh xạ, Qt, Card Info/lịch sử trước/sau nhập lại và cập nhật. Bằng chứng native đã có không điền thay các ô này. Giữ `ANKI_ENABLED=0` đến khi người phụ trách cho phép tải.
- **Sau khi xác nhận nhóm học và thiết bị thật:** thực hiện phiên tự nguyện theo [mục 7 của kế hoạch](../Ke-hoach-12-tuan.md#7-quyết-định-mở-beta-và-vận-hành): ít nhất 6/10 người đầu hoàn tất/mở lời giải, 3 người quay lại B; chưa có dữ liệu thật để xác nhận các mốc hoặc D7.
- **Sau khi xác nhận máy chủ/người trực/hộp thư:** dùng [quy trình vận hành đã có](deployment.md#chuẩn-bị-máy-vận-hành) cho môi trường đích, migration, TLS thật, cảnh báo có nhận được và phục hồi từ bản sao mã hóa ngoài máy. Cần quyết định triển khai và mở/hoãn kèm phiên bản, giờ thực và người chịu trách nhiệm; chưa có quyết định đó.
