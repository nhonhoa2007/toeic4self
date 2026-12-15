# TOEIC public learning product brief

## 1. Định hướng sản phẩm

**Đối tượng ra mắt đầu tiên**

Người học Việt Nam đang ở khoảng 450–650 điểm, cần một phiên học 10–15 phút mỗi ngày và muốn biết chính xác vì sao mình sai.

**Lời hứa sản phẩm**

Mỗi ngày người học nhận được một phiên luyện ngắn theo điểm yếu, có giải thích tiếng Việt, nghe lại được nội dung và có lịch ôn những câu chưa nhớ.

**Sản phẩm nên chứng minh trước**

Một người dùng mới có thể hoàn thành phiên đầu tiên trong dưới 5 phút, hiểu ít nhất một lỗi của mình, rồi quay lại để ôn vào ngày được đề xuất.

**Chỉ số chính**

- Activation: người dùng hoàn thành ít nhất 5 câu và xem một lời giải trong phiên đầu.
- D1/D7 retention: người dùng quay lại vào ngày kế tiếp và trong tuần đầu.
- Learning value: tỷ lệ câu đã sai nhưng trả lời đúng trong lần ôn tiếp theo.
- Content quality: tỷ lệ báo lỗi nội dung trên mỗi 1.000 lượt làm.
- Growth: số lượt đăng ký hợp lệ đến từ từng kênh và tỷ lệ chuyển thành activation.

## 2. Phạm vi MVP public

### Bắt buộc

- Một nhóm nội dung tự soạn hoặc có giấy phép rõ ràng, bắt đầu với Part 5 và một phần Part 2.
- Câu hỏi, lựa chọn, đáp án, lời giải tiếng Việt, chủ điểm và độ khó.
- Audio do dự án tự sản xuất hoặc dùng nguồn có quyền phân phối.
- Flashcard từ những câu người dùng sai.
- Lịch ôn lại và ghi nhận nguyên nhân sai.
- Tài khoản, xóa tài khoản, xuất dữ liệu cơ bản và trang chính sách quyền riêng tư.
- Báo lỗi câu hỏi, quy trình duyệt và lịch sử phiên bản nội dung.
- Landing page có demo dùng thử ngay, giới thiệu rõ dự án độc lập.

### Chưa nên làm ở bản đầu

- Đủ cả 7 Part với hàng nghìn câu.
- Marketplace cho giáo viên.
- Chatbot mở tự do không có giới hạn chi phí.
- Chấm Speaking tự động trước khi có dữ liệu và tiêu chí kiểm định.
- Sao chép đề thi, audio hoặc hình ảnh có bản quyền để làm phong phú kho nội dung.

## 3. Dữ liệu production cần có

Mỗi nội dung cần một hồ sơ nguồn. Không đưa một câu hỏi vào production nếu thiếu source_id, tình trạng quyền sử dụng và người duyệt.

<pre>
{
  "id": "q-p5-0001",
  "content_type": "question",
  "part": 5,
  "prompt": "...",
  "options": {"A": "...", "B": "...", "C": "...", "D": "..."},
  "answer": "C",
  "explanation_vi": "...",
  "tags": ["word_form", "adverb"],
  "difficulty": 2,
  "locale": "vi-VN",
  "source_id": "source-own-0001",
  "status": "published",
  "review": {
    "created_by": "author-id",
    "checked_by": ["reviewer-id"],
    "checked_at": "2026-12-14T00:00:00Z"
  },
  "version": 1
}
</pre>

Các bảng hoặc collection tối thiểu:

- content_items: câu hỏi, bài đọc, transcript, lời giải.
- content_groups: nhóm câu dùng chung một audio hoặc passage.
- media_assets: audio, ảnh, waveform, transcript segment.
- vocab_items: từ, từ loại, nghĩa, ví dụ, collocation, audio.
- grammar_lessons: lý thuyết và bài tập liên quan.
- content_sources: nguồn, tác giả, license, phạm vi sử dụng, bằng chứng cấp phép.
- content_reviews: người duyệt, checklist, lỗi, quyết định xuất bản.
- content_reports: báo lỗi từ người dùng và trạng thái xử lý.
- users, consents, study_sessions, question_attempts, review_schedules.
- events: sự kiện sản phẩm đã giảm dữ liệu nhận dạng cá nhân.

## 4. Chính sách nội dung và thương hiệu

ETS công bố rằng bài thi và tài liệu liên quan được bảo hộ bản quyền. Trang cấp phép của ETS cũng nêu rằng yêu cầu đăng nội dung trên website công khai, không bảo mật, thường không được cấp phép. Chính sách TOEIC liệt kê một số gói mẫu có thể xin license, nhưng không cấp phép cho toàn bộ form đề hoặc từng câu hỏi riêng lẻ theo chính sách công bố.

Vì vậy, hướng an toàn cho MVP là:

1. Tự viết câu hỏi, đoạn đọc, lời giải và kịch bản audio.
2. Chỉ sử dụng dataset, ảnh, font và audio có license cho phép phân phối công khai.
3. Lưu bằng chứng license trong content_sources.
4. Gắn attribution theo yêu cầu của từng nguồn.
5. Không dùng logo ETS hoặc thiết kế khiến người dùng nghĩ dự án được ETS chứng nhận.
6. Nếu nhắc đến TOEIC®, dùng như tên bài thi để mô tả tương thích, thêm thông báo dự án độc lập và kiểm tra hướng dẫn thương hiệu hiện hành.
7. Không đưa các câu, đoạn nghe, hướng dẫn hoặc bản dịch lấy từ đề ETS vào production khi chưa có văn bản cho phép.

Các trang cần đọc trước khi phát hành là [ETS Permissions](https://www.ets.org/legal/permissions.html), [ETS Licensing Policies](https://www.ets.org/legal/permissions/licensing.html), [ETS Trademark Guidelines](https://www.ets.org/legal/trademarks.html) và [ETS Terms of Use](https://www.ets.org/legal/terms.html). Đây là hướng dẫn thực hành, không thay thế tư vấn luật.

## 5. Luồng kiểm duyệt nội dung

Tác giả tạo bản nháp → kiểm tra đáp án và giải thích → kiểm tra ngôn ngữ và độ khó → kiểm tra quyền sử dụng media → duyệt độc lập → xuất bản phiên bản → theo dõi báo lỗi → sửa bằng phiên bản mới, giữ lịch sử.

Checklist trước khi xuất bản:

- Chỉ một đáp án đúng.
- Các lựa chọn nhiễu hợp lý nhưng không gây tranh cãi.
- Giải thích khớp với câu hỏi và đáp án.
- Không còn lỗi chính tả, dịch máy hoặc dữ kiện lỗi thời.
- Audio nghe rõ, âm lượng ổn định và có transcript.
- Có nguồn và license cho từng asset.
- Có tags để phân tích điểm yếu.

## 6. Kế hoạch ra mắt 90 ngày

### Tuần 1–2

- Chọn một phân khúc, ví dụ 450–650 điểm.
- Chốt tên thương hiệu riêng, tên miền không chứa TOEIC.
- Viết 100 câu Part 5, 50 câu Part 2 và 20 bài đọc ngắn.
- Thu âm hoặc tạo 50 audio có quyền phân phối.
- Dựng landing page và form nhận phản hồi.

### Tuần 3–6

- Hoàn thiện đăng nhập, phiên luyện, lời giải, lịch ôn và báo lỗi.
- Mời 10–20 người học thử.
- Đo thời gian đến câu đúng đầu tiên, lỗi nội dung và tỷ lệ hoàn thành.
- Sửa nội dung trước khi mở rộng số lượng.

### Tuần 7–10

- Public beta.
- Xuất bản các bài giải ngắn, sample lesson và video hướng dẫn.
- Cho phép chia sẻ kết quả phiên học, không công khai dữ liệu cá nhân mặc định.
- Xây referral đơn giản bằng link mời bạn học.

### Tuần 11–12

- Giữ lại kênh có activation và D7 tốt nhất.
- Tối ưu SEO cho các trang bài học do dự án tự tạo.
- Tạo newsletter hoặc lịch nhắc học có sự đồng ý.
- Công bố changelog, tiêu chuẩn nội dung và cách báo lỗi.

## 7. Kênh để nhiều người biết đến

Ưu tiên kênh có thể chứng minh giá trị bằng một bài học ngắn:

- SEO: trang giải thích ngữ pháp, từ vựng theo chủ đề và bài luyện tự soạn.
- TikTok, Reels, YouTube Shorts: một lỗi thường gặp, một câu hỏi, một lời giải.
- Cộng đồng học tiếng Anh: chia sẻ bài học miễn phí và nhận phản hồi, không spam link.
- GitHub: công khai mã nguồn phần không chứa nội dung được cấp phép hạn chế, schema, importer và tiêu chuẩn đóng góp.
- Newsletter: gửi phiên luyện 10 phút theo lịch người dùng đã chọn.
- Referral: mời bạn học cùng làm một mini-test.

Đừng mua quảng cáo trước khi biết người dùng có hoàn thành phiên đầu và quay lại hay không.

## 8. An toàn production

- Không trả đáp án hoặc nội dung quản trị trong payload dành cho client trước khi người dùng nộp bài.
- Rate limit đăng nhập, gửi audio, tạo phiên và API AI.
- Lưu password bằng dịch vụ xác thực chuẩn, không tự mã hóa thủ công.
- Tách bucket media public khỏi dữ liệu người dùng.
- Ghi audit log cho thay đổi nội dung.
- Có backup và quy trình khôi phục.
- Cho người dùng xem, xóa và quản lý dữ liệu cá nhân.
- Đặt ngân sách và giới hạn cho các tính năng AI.
- Có trang liên hệ bản quyền và quy trình gỡ nội dung khi nhận khiếu nại.

## 9. Quyết định go / no-go

**Go cho public beta** nếu bạn có 100–200 nội dung tự soạn hoặc được cấp phép, một reviewer thứ hai, một luồng báo lỗi và đo được activation.

**Chưa nên mở rộng marketing** nếu nội dung lấy từ sách hoặc đề thi mà chưa có giấy phép, đáp án chưa được kiểm tra độc lập, hoặc người dùng chưa hiểu giá trị trong phiên đầu.

### Một câu định vị có thể dùng

> Nền tảng luyện TOEIC độc lập cho người học Việt Nam muốn biết mình sai ở đâu và có một phiên ôn ngắn mỗi ngày.

Câu này nên được kiểm chứng với người dùng, không xem là kết luận cuối cùng.
