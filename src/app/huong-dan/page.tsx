import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { source } from '@/server/release-format'
import { ConsentSettings } from '@/components/consent-settings'
import { DeckDownload } from '@/components/deck-download'
import { SiteFrame } from '@/components/site-frame'
import { getSite } from '../site'

export const metadata = { title: 'Cách học, nguồn và quyền riêng tư | Chạm Từ' }

export default async function GuidePage() {
  const { mode, ankiEnabled, analytics, contact, lessons } = await getSite()
  return (
    <SiteFrame draft={mode === 'draft'} ankiEnabled={ankiEnabled}>
      <div className="content-narrow guide">
        <Link href="/" className="back-link"><ArrowLeft size={17} /> Về trang chủ</Link>
        <h1>Học cùng Chạm Từ</h1>
        <section>
          <h2>Cách luyện 5 câu</h2>
          <ol>
            <li>Chọn chủ đề để làm ngay hoặc xem thẻ trước. Chạm vào thẻ hay nhấn phím cách để lật.</li>
            <li>Chọn một đáp án bằng chuột hoặc phím mũi tên. Nếu chưa chắc, đánh dấu <strong>Mình đang đoán</strong> rồi nộp. Mất mạng thì giữ trang mở và nhấn <strong>Thử lại</strong> khi có kết nối.</li>
            <li>So sánh lời giải các phương án. Bạn có thể báo lỗi ngay dưới thẻ hoặc câu đã chấm.</li>
            <li>Câu sai hoặc đoán sẽ vào <strong>Sổ lỗi</strong>. Ngày mai, mở <strong>Đến hạn</strong> trên chính trình duyệt này để thử ngữ cảnh mới. Ôn đúng và chắc chắn thì lần kế tiếp cách 3 ngày, rồi 7 ngày. Sai hoặc đoán thì ôn lại vào ngày hôm sau, theo giờ Việt Nam.</li>
          </ol>
        </section>
        <section id="rieng-tu">
          <h2>Quyền riêng tư</h2>
          <p><strong>Học không cần tài khoản.</strong> Máy chủ nhận mã câu, phiên bản, phương án và dấu đoán để chấm, cùng mã thẻ và mã hẹn khi ôn. Trình duyệt lưu các lượt làm, sổ lỗi và lịch ôn trong IndexedDB đến khi bạn xóa hoặc trình duyệt dọn dữ liệu. Ai dùng cùng hồ sơ trình duyệt cũng có thể xem sổ.</p>
          <p><strong>Đo lường mặc định tắt.</strong> Khi bạn đồng ý, trình duyệt lưu lựa chọn, mã ngẫu nhiên và kênh đầu tiên. Máy chủ nhận mã này, kênh, mã phiên, thời điểm và các lượt mở bài, nộp câu, mở lời giải, hoàn tất bài, ôn, báo lỗi{ankiEnabled && ' và tải thẻ'}. Tùy lượt, có thêm mã bài, phiên bản, mã câu và thẻ, đúng sai và dấu đoán.</p>
          <p>Sự kiện chi tiết được giữ 30 ngày để tính lượt học và quay lại, sau đó chỉ giữ số tổng hợp. Đổi máy hay từ chối đo có thể khiến thống kê thiếu lượt. Bạn vẫn học được khi từ chối hoặc rút đồng ý.</p>
          <p><strong>Muốn xóa sớm?</strong> Xóa sự kiện trước khi xóa dữ liệu trang để trình duyệt còn mã yêu cầu xóa. Rút đồng ý sẽ dừng gửi mới và giữ mã để bạn xóa sau. Xóa tiến độ trên máy là thao tác riêng. Các thao tác này không xóa số liệu tổng hợp hoặc báo lỗi đã gửi.</p>
          <ConsentSettings enabled={analytics} />
        </section>
        {ankiEnabled && (
          <section id="anki">
            <h2>Nhập thẻ vào Anki Desktop</h2>
            <p>Tệp văn bản UTF-8 gồm {lessons.reduce((count, lesson) => count + lesson.cards.length, 0)} ghi chú. Mỗi dòng ứng với một thẻ. Lịch ôn trên web và trong Anki độc lập.</p>
            <DeckDownload analytics={analytics} />
            <ol>
              <li>Sao lưu hồ sơ. Tạo một loại ghi chú riêng với 9 trường theo thứ tự <strong>ID, Từ, Từ loại, Nghĩa Việt, Cụm từ, Ví dụ, Dịch ví dụ, Nguồn, Phiên bản</strong>.</li>
              <li>Giữ ID ở trường đầu để nhận diện ghi chú. Đặt <code>{'{{Từ}}'}</code> ở mặt trước, nghĩa và ví dụ ở mặt sau. Ẩn ID ở cả hai mặt.</li>
              <li>Trong mục nhập tệp, chọn loại ghi chú vừa tạo, dấu phân cách tab và ánh xạ 9 cột theo đúng thứ tự. Kiểm tra bản xem trước và dấu tiếng Việt.</li>
              <li>Khi nhập lại, dùng cùng loại ghi chú, ghép theo trường đầu và chọn cập nhật ghi chú có sẵn. Kiểm tra số thẻ và lịch ôn sau khi nhập.</li>
            </ol>
            <a href="https://docs.ankiweb.net/importing/text-files.html" rel="noreferrer">Tài liệu nhập tệp của Anki</a>
            {lessons[0] && <p><Link href={'/?lesson=' + lessons[0].id + '&src=anki'}>Thử 5 câu trên web</Link></p>}
          </section>
        )}
        <section id="nguon">
          <h2>Nguồn và giấy phép</h2>
          <p>Danh sách từ dựa trên <a href="https://www.newgeneralservicelist.com/toeic-service-list">TOEIC® Service List 1.2</a> của Charles Browne và Brent Culligan. Một phần nội dung chuyển thể từ <a href="https://github.com/goodspeed2011/scenewords">Scenewords</a> của Dictation Trainer. Xem <a href="https://github.com/goodspeed2011/scenewords/blob/f3f2bfdbb01a515cb871b0bfd32d09161739d309/CONTENT_LICENSE.md">giấy phép tại phiên bản nguồn</a>.</p>
          <p>{source.changes} Chạm Từ tự soạn câu luyện và lời giải theo ngữ cảnh công việc.</p>
          <p>Nguồn từ vựng và phần chuyển thể dùng giấy phép <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Khi chia sẻ, hãy ghi công, liên kết nguồn và giấy phép, nêu thay đổi và áp dụng cùng giấy phép cho bản chuyển thể.</p>
          <p>Theo tác giả Scenewords, bản dịch gốc do AI tạo và chưa được người bản ngữ rà soát.</p>
        </section>
        <section id="dieu-khoan">
          <h2>Điều khoản sử dụng</h2>
          <p>Chạm Từ dành cho tự học. Kết quả chỉ phản ánh bài luyện bạn vừa làm và không dự đoán điểm thi. Nội dung và khả năng truy cập từng bài có thể thay đổi khi cần sửa lỗi. Hãy tôn trọng giấy phép nội dung và không gửi báo lỗi hàng loạt.</p>
          <div className="ets-notice"><ShieldCheck size={18} /><p>TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.</p></div>
        </section>
        <section id="lien-he">
          <h2>Liên hệ và báo lỗi</h2>
          <p>Chọn <strong>Báo lỗi</strong> trên thẻ hoặc câu đã chấm. Nhóm phụ trách nhận loại lỗi, mã yêu cầu, mã nội dung và phiên bản để kiểm tra, kể cả khi bạn tắt đo lường. Không cần tên hay email.</p>
          {contact ? <p>Về quyền riêng tư, bản quyền hoặc hỗ trợ khác, viết đến <a href={'mailto:' + contact}>{contact}</a>. Vui lòng không gửi mã hẹn ôn hay dữ liệu cá nhân không cần thiết.</p>
            : <p>Hiện chưa có địa chỉ email hỗ trợ được công bố.</p>}
        </section>
      </div>
    </SiteFrame>
  )
}
