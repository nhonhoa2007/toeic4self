# Kiểm tra tương thích trình duyệt

Ngày kiểm tra: 16/12/2026. Dùng Playwright **1.66.0** cài trong dự án, chạy headless trên Arch Linux x86_64, không dùng hồ sơ trình duyệt cá nhân.

## Engine và phạm vi

| Project | Engine đã khởi chạy thật | Bản Playwright browser | Kết quả cuối |
| --- | --- | --- | --- |
| chromium | Chromium 160.0.8195.19 | chromium headless shell 1259 | 37 đạt, 0 bỏ qua |
| firefox | Firefox 162.0 | firefox 1586 | 37 đạt, 0 bỏ qua |
| webkit | WebKit 27.2 | webkit 2405 | 37 đạt, 0 bỏ qua |

Các ca dùng khung nhìn 360 × 800 và 1440 × 900. Một ca bật cảm ứng, mật độ điểm ảnh 2, mobile viewport và múi giờ America/Los_Angeles để thử nửa đêm Việt Nam; mỗi engine giữ user agent riêng. Đây là kiểm tra engine desktop trên Linux với mô phỏng đầu vào/khung nhìn, **chưa phải nghiệm thu Safari trên iPhone hay Chrome/Firefox trên điện thoại thật**.

## Lệnh chạy lại

Cài binary của phiên Playwright trong dự án vào cache người dùng:

~~~sh
pnpm exec playwright --version
pnpm exec playwright install --no-remove firefox webkit
~~~

Trên hệ điều hành được Playwright hỗ trợ, có thể dùng lệnh chính thức pnpm exec playwright install --with-deps firefox webkit nếu người vận hành cho phép cài thư viện hệ thống. Phiên kiểm tra này không chạy lệnh đó và không sửa gói hệ thống.

Mặc định vẫn chỉ chọn Chromium; Firefox và WebKit có default: false, chỉ chạy khi yêu cầu bằng --project:

~~~sh
pnpm test:e2e
pnpm test:e2e --list
pnpm test:e2e --project=firefox
pnpm test:e2e --project=webkit
~~~

Để kiểm tra cả giao diện đồng ý đo lường, dùng cấu hình thử sau. Các ca đồng ý/xóa chặn và giả lập HTTP /api/events; URL PostgreSQL dưới đây chỉ bật giao diện, không cung cấp cơ sở dữ liệu thật:

~~~sh
ANALYTICS_ENABLED=1 COHORT=closed DATABASE_URL=postgresql://127.0.0.1:1/browser_test pnpm test:e2e --project=firefox
ANALYTICS_ENABLED=1 COHORT=closed DATABASE_URL=postgresql://127.0.0.1:1/browser_test pnpm test:e2e --project=webkit
ANALYTICS_ENABLED=1 COHORT=closed DATABASE_URL=postgresql://127.0.0.1:1/browser_test pnpm test:e2e --project=chromium --project=firefox --project=webkit --workers=4
~~~

Playwright tự khởi động Next dev ở 127.0.0.1:3100 và dừng sau lệnh kiểm thử. Không chạy đồng thời một build production trong cùng worktree. Nếu dùng PLAYWRIGHT_BASE_URL, bộ kiểm thử dùng máy chủ đó và người vận hành chịu trách nhiệm cấu hình/dừng máy chủ.

## Chuẩn bị WebKit trên máy Arch trong phiên này

Playwright báo hệ điều hành chưa được hỗ trợ chính thức và tải bản Ubuntu 24.04. Firefox chạy ngay; WebKit ban đầu không chạy vì thiếu libicudata.so.74, libicui18n.so.74, libicuuc.so.74 và libxml2.so.2.

Đã tải hai gói từ kho Ubuntu qua HTTPS, đối chiếu SHA-256 với chỉ mục noble-updates/main/binary-amd64/Packages.xz, rồi chỉ giải nén vào ~/.cache/ms-playwright/toeic4self-webkit-deps. Các symlink trong webkit-2405/minibrowser-{wpe,gtk}/sys/lib trỏ tới thư viện giải nén cùng phiên bản ABI. Không nối tên ICU 74 sang ICU 78 của hệ thống, không bỏ qua kiểm tra host và không sửa /usr/lib hay cấu hình trình duyệt mặc định.

| Gói cache | Phiên bản | SHA-256 |
| --- | --- | --- |
| libicu74 | 74.2-1ubuntu3.3 | 8f7ffb2b03dbad52edd6244b80ea17a08c6ac72852a0755c799cfa0ad29548d0 |
| libxml2 | 2.9.14+dfsg-1.3ubuntu3.10 | c5a065f85c1e6f605741e365e40cad71c3ceb0e85e2791400bd35b8896e12ad1 |

Đường dẫn gói trong kho https://archive.ubuntu.com/ubuntu/ lần lượt là pool/main/i/icu/libicu74_74.2-1ubuntu3.3_amd64.deb và pool/main/libx/libxml2/libxml2_2.9.14+dfsg-1.3ubuntu3.10_amd64.deb. Manifest có URL, phiên bản và checksum được lưu ở ~/.cache/ms-playwright/toeic4self-webkit-deps/manifest.json.

Sau khi Playwright thay bản browser hoặc dọn cache, cần cài lại thư viện tương ứng hoặc chuyển kiểm thử sang hệ điều hành được hỗ trợ. Bộ dự án không tự tải hay tự chỉnh thư viện trên máy khác.

## Kết quả và lỗi xác nhận

Hai lượt đầu với đo lường thử bật đạt 36/36 trên Firefox (46 giây) và 36/36 trên WebKit (41,7 giây), không bỏ qua ca nào. Lượt chạy gộp sau đó đạt 71/72 và bắt được lỗi thời điểm thật trên Firefox: từ liên kết bài, người học chọn Đến hạn trước khi tải câu A xong; màn hình chờ che câu B rồi phản hồi A về chậm đưa người học trở lại bài luyện.

Đã sửa bằng cách hủy yêu cầu tải A khi đổi màn hình và bỏ qua phản hồi đã lỗi thời; đồng thời kết thúc trạng thái chờ ngay khi người học chọn ôn. Ca hồi quy chủ động giữ phản hồi A, mở câu B, trả phản hồi cũ, rồi chấm B và xác nhận phần đối chiếu vẫn thuộc B. Ca này đã được quan sát thất bại trước bản sửa; sau đó ca này cùng toàn bộ lịch 1/3/7 ngày đạt 6/6 trên ba engine.

Lệnh ba project cuối trong mục trên đạt **111/111, không bỏ qua**, trong 1,7 phút ở lượt cuối: 37 ca cho mỗi engine. Lượt này đã dùng tên cảm ứng trung tính và user agent riêng cho mỗi engine, thay cho nhãn Pixel 5 cũ.

Các kiểm tra mã liên quan cũng đạt:

~~~sh
pnpm typecheck
pnpm exec eslint playwright.config.ts e2e src/components/study-app.tsx src/lib/study/api.ts
pnpm exec vitest run src/lib/study/database.test.ts src/lib/study/schedule.test.ts tests/participation-client.test.ts
git diff --check
~~~

Vitest đạt 21/21 ca trong ba tệp. Lệnh pnpm test:e2e --list sau cấu hình mới chỉ liệt kê 37 ca Chromium; không tự nhân ba khối lượng CI. Không có ca nào bị đổi sang bỏ qua để đạt kết quả trên.

Các hành trình gồm 100 thẻ và 10 bài; 5 câu A/lời giải; sai/đoán; IndexedDB qua tải lại, live update, reset giữa tab, chặn lưu trữ và phản hồi chấm về muộn; lịch B và trạng thái Đã học; A/B chỉ sau chấm đúng hoặc sai; mất mạng/thử lại giữ đáp án; nộp trùng; khác múi giờ; bàn phím/focus/tràn ngang; chia sẻ canonical; báo lỗi với request ID ổn định; đồng ý/rút/xóa thử lại và hồ sơ độc lập; Anki bị ẩn khi chưa bật.

Phần sự kiện được giả lập trong các ca giao diện, nên kết quả không chứng minh lưu/phục hồi PostgreSQL hay xóa dữ liệu production. Nội dung chạy ở chế độ nháp loopback, không thay thế duyệt ngôn ngữ độc lập, thử Anki Desktop, nghiên cứu người dùng hay phê duyệt phát hành.

Các tệp thay đổi trong đợt tương thích: playwright.config.ts, e2e/study-boundaries.spec.ts, src/components/study-app.tsx, src/lib/study/api.ts và tài liệu này. Giữ nguyên mọi sửa đổi chưa commit của các đợt trước và không sửa package.json, API contract hoặc hạ tầng. Sau lượt cuối, Next dev/Playwright đã dừng và cổng loopback 3100 không còn listener.

## Tài liệu đã đối chiếu

- [Playwright projects](https://playwright.dev/docs/test-projects) và khai báo TestProject.default trong node_modules/.pnpm/playwright@1.66.0/node_modules/playwright/types/test.d.ts của phiên cài đặt.
- [Playwright browsers và thư viện](https://playwright.dev/docs/browsers); đường dẫn binary/phiên bản được kiểm bằng CLI cục bộ và browser.version() sau khi launch.
- [Playwright emulation](https://playwright.dev/docs/emulation) cho giới hạn mô phỏng thiết bị.
