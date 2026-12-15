# Chỉ đọc bốn trường do toeic_metrics ghi. Cửa sổ 5 phút.
NF == 4 && $1 >= now - 300 && $1 <= now {
  total++
  if ($2 >= 500) errors++
  if ($2 == 429) limited++
  if ($4 == "grade") {
    grades++
    if ($3 >= 1) slow++
    if ($2 >= 500) failed++
  }
}
END {
  if (failed) print "Chấm bài lỗi 5xx:", failed
  if (total && errors * 100 >= total) print "Lỗi 5xx từ 1%:", errors, "/", total
  if (limited >= 10) print "Nhiều lần chặn 429:", limited
  if (grades && slow * 20 > grades) print "Trên 5% lượt chấm từ 1 giây:", slow, "/", grades
  if (failed || (total && errors * 100 >= total) || limited >= 10 || (grades && slow * 20 > grades)) exit 1
}
