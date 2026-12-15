import { getSite } from '../site'

const distinctions: Record<string, [string, string, string]> = {
  '01': ['invoice', 'receipt', 'Cần biết còn phải trả bao nhiêu? Xem invoice. Muốn chứng minh đã trả tiền để đổi hàng? Hãy giữ receipt.'],
  '02': ['enclose', 'download', 'Khi gửi thư giấy, người gửi dùng enclose để nói mình kèm thêm tài liệu. Khi nhận đường dẫn, người nhận dùng download để tải tệp về máy.'],
  '03': ['supervisor', 'supervise', 'Sau your, bạn cần một danh từ chỉ người quản lý như supervisor. Sau will, bạn cần động từ nguyên mẫu supervise để nói người đó làm gì.'],
  '04': ['postpone', 'reschedule', 'Họp muộn hơn dự kiến thì có thể dùng postpone. Nếu đổi giờ họp từ chiều lên sáng, hãy dùng reschedule vì cuộc họp được đưa lên sớm hơn.'],
  '05': ['recipient', 'courier', 'Tên người cần nhận bưu kiện nằm ở ô recipient. Người chuyển bưu kiện đến địa chỉ đó là courier.'],
  '06': ['luggage', 'itinerary', 'Bạn gửi luggage ở quầy giữ đồ. Để xem giờ tàu và các điểm dừng, bạn mở itinerary. Một từ chỉ hành lý, từ kia chỉ lịch trình.'],
  '07': ['complimentary', 'convenient', 'Bữa sáng complimentary đã nằm trong giá phòng. Bữa sáng vào giờ convenient thì hợp lịch của bạn, nhưng vẫn có thể tính phí.'],
  '08': ['electrical', 'faulty', 'Electrical cho biết công tắc thuộc hệ thống điện. Để báo rằng công tắc bị hỏng, hãy dùng faulty.'],
  '09': ['audit', 'auditor', 'Audit là cuộc kiểm tra sổ sách. Nếu câu nói đến người yêu cầu bạn gửi bản sao kê để kiểm tra, hãy chọn auditor.'],
  '10': ['polite', 'sincerely', 'Trước danh từ reply, dùng tính từ polite để tả lời hồi đáp lịch sự. Trước động từ apologize, dùng trạng từ sincerely để diễn tả sự chân thành.'],
}

export async function lessonPreview(id: string) {
  const site = await getSite()
  const lesson = site.lessons.find(item => item.id === id)
  if (!lesson || site.mode === 'unavailable') return null
  const [first, second, explanation] = distinctions[id]
  const left = lesson.cards.find(card => card.word === first)
  const right = lesson.cards.find(card => card.word === second)
  if (!left || !right) return null
  return {
    title: lesson.title, version: lesson.version, left, right, explanation,
    heading: first + ' hay ' + second + '?',
    origin: site.origin, draft: site.mode === 'draft', ankiEnabled: site.ankiEnabled,
    analytics: site.analytics, index: site.index,
  }
}
