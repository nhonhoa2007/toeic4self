export interface Card {
  id: string
  word: string
  partOfSpeech: string
  meaningVi: string
  collocation: string
  exampleEn: string
  exampleVi: string
  sourceIds: string[]
  license: string
}

export interface Lesson {
  id: string
  title: string
  version: number
  cards: Card[]
}

export interface Question {
  id: string
  prompt: string
  options: string[]
}

export interface Answer {
  correctIndex: number
  explanationsVi: string[]
  cardId: string
  reviewToken?: string
  comparison?: {
    question: Question
    answer: Pick<Answer, 'correctIndex' | 'explanationsVi'>
  }
}

// Chỉ dùng ở máy chủ. Vị trí đáp án bắt đầu từ 0.
export interface DraftLesson extends Lesson {
  status: 'needs_review'
  pairs: {
    cardId: string
    a: Question & Pick<Answer, 'correctIndex' | 'explanationsVi'>
    b: Question & Pick<Answer, 'correctIndex' | 'explanationsVi'>
  }[]
}

// GET /api/lessons trả về Lesson[].
// GET /api/practice?lessonId=01 trả về Question[] gồm 5 câu A.
// POST /api/review nhận {cardId, reviewToken} và trả về một Question cho câu B.
// POST /api/grade nhận {questionId, selectedIndex, guessed, version, reviewToken?}.
// Bản phát hành yêu cầu mã hẹn khi lấy và chấm câu B. Answer có mã hẹn nếu cần ôn tiếp.
// Chỉ sau khi chấm B hợp lệ, Answer.comparison trả câu A và lời giải để đối chiếu.
// Mọi lỗi API trả về {error: string} cùng mã HTTP phù hợp.
