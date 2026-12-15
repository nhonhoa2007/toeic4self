import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { Client } from 'pg'

const usage = 'Dùng pnpm ops migrate | purge | report [YYYY-MM-DD YYYY-MM-DD] | issues [ID open|confirmed|fixed|dismissed [blocking|normal]]'

async function issues(db: Client, args: string[]) {
  if (!args.length) {
    return (await db.query(`SELECT id, created_at, updated_at, cohort, lesson_id, version, card_id, question_id,
      kind, state, blocking FROM participation.issues
      ORDER BY (state IN ('open','confirmed')) DESC, blocking DESC, id DESC`)).rows
  }
  const [id, state, priority] = args
  if (!/^[1-9]\d*$/.test(id) || !['open','confirmed','fixed','dismissed'].includes(state) ||
    (priority !== undefined && !['blocking','normal'].includes(priority)) || args.length > 3) throw new Error(usage)
  const result = await db.query(`UPDATE participation.issues SET state = $2, blocking = coalesce($3,blocking),
    updated_at = now() WHERE id = $1 RETURNING id, state, blocking`,
  [id, state, priority === undefined ? null : priority === 'blocking'])
  if (!result.rowCount) throw new Error('Không tìm thấy báo lỗi.')
  return result.rows[0]
}

async function purge(db: Client) {
  // Khóa các lệnh ghi để xóa sớm và gộp ngày không xen giữa hai bước.
  await db.query('LOCK participation.events IN SHARE ROW EXCLUSIVE MODE')
  const archived = await db.query(`INSERT INTO participation.archive SELECT * FROM participation.live_daily
    WHERE day < current_date - 29`)
  const removed = await db.query('DELETE FROM participation.events WHERE day < current_date - 29')
  await db.query('DELETE FROM participation.erased WHERE expires_at <= now()')
  return { archived: archived.rowCount, removed: removed.rowCount }
}

async function report(db: Client, args: string[]) {
  if (args.length && (args.length !== 2 || args[0] > args[1] || args.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d)))) {
    throw new Error(usage)
  }
  const range = args.length ? args : ['-infinity', 'infinity']
  // Một truy vấn giữ cùng ảnh chụp cho các phần và chỉ tính live_daily một lần.
  const { rows } = await db.query(`WITH daily AS MATERIALIZED (
      SELECT * FROM participation.daily WHERE day BETWEEN $1::date AND $2::date
    ), recent AS (
      SELECT cohort, count(DISTINCT browser_hash) AS reviewers, count(*) AS tried_b
      FROM participation.outcomes WHERE mature AND tried AND day >= current_date - 29
        AND day BETWEEN $1::date AND $2::date GROUP BY cohort
    ), channels AS (
      SELECT day, cohort, source, starts, completions, eligible_d7, returned_d7,
        missed_pairs, tried_b, reused_b, reviewers, downloads, reported, answers, wrong, guessed_right
      FROM daily WHERE dimension = 'channel'
    ), totals AS (
      SELECT cohort, source, sum(starts) AS starts, sum(completions) AS completions,
        sum(eligible_d7) AS eligible_d7, sum(returned_d7) AS returned_d7,
        sum(missed_pairs) AS missed_pairs, sum(tried_b) AS tried_b, sum(reused_b) AS reused_b,
        sum(downloads) AS downloads, sum(reported) AS reported
      FROM channels GROUP BY cohort, ROLLUP(source)
    ), ratios AS (
      SELECT *, CASE WHEN source IS NULL OR eligible_d7 >= 20 THEN round(100 * completions / nullif(starts,0), 2) END AS completed_pct,
        CASE WHEN source IS NULL OR eligible_d7 >= 20 THEN round(100 * returned_d7 / nullif(eligible_d7,0), 2) END AS d7_pct,
        CASE WHEN source IS NULL OR eligible_d7 >= 20 THEN round(100 * tried_b / nullif(missed_pairs,0), 2) END AS tried_pct,
        CASE WHEN source IS NULL OR eligible_d7 >= 20 THEN round(100 * reused_b / nullif(tried_b,0), 2) END AS reused_pct
      FROM totals
    ), questions AS (
      SELECT day, cohort, lesson_id, version, card_id, question_id, variant, answers, wrong, guessed_right,
        missed_pairs, tried_b, reused_b FROM daily WHERE dimension = 'question'
    ), ranked AS (
      SELECT cohort, lesson_id, version, question_id, variant, sum(wrong) AS wrong, sum(answers) AS answers,
        sum(guessed_right) AS guessed_right,
        row_number() OVER (PARTITION BY cohort ORDER BY sum(wrong) DESC, question_id, version) AS rank
      FROM questions GROUP BY cohort, lesson_id, version, question_id, variant HAVING sum(wrong) > 0
    ), flags AS (
      SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, cohort, lesson_id, version,
        count(*) FILTER (WHERE state IN ('confirmed', 'fixed')) AS confirmed,
        count(*) FILTER (WHERE state IN ('open','confirmed') AND blocking) AS open_blocking,
        count(*) FILTER (WHERE state IN ('open','confirmed') AND kind = 'answer') AS open_answer
      FROM participation.issues WHERE cohort <> 'internal'
      GROUP BY 1,2,3,4
    ), quality AS (
      SELECT day, cohort, lesson_id, version, coalesce(answers,0) AS answers, coalesce(confirmed,0) AS confirmed,
        coalesce(open_blocking,0) AS open_blocking, coalesce(open_answer,0) AS open_answer,
        round(1000.0 * coalesce(confirmed,0) / nullif(answers,0),2) AS confirmed_per_1000
      FROM (SELECT * FROM daily WHERE dimension = 'version') v
      FULL JOIN flags USING (day, cohort, lesson_id, version) WHERE day BETWEEN $1::date AND $2::date
    ), versions AS (
      SELECT cohort, lesson_id, version, sum(answers) AS answers, sum(confirmed) AS confirmed,
        sum(open_blocking) AS open_blocking, sum(open_answer) AS open_answer,
        round(1000.0 * sum(confirmed) / nullif(sum(answers),0),2) AS confirmed_per_1000
      FROM quality GROUP BY cohort, lesson_id, version
    )
    SELECT current_date::text AS today_vn,
      coalesce((SELECT json_agg(q ORDER BY cohort, lesson_id, version) FROM versions q), '[]') AS versions,
      coalesce((SELECT json_agg(p ORDER BY cohort) FROM recent p), '[]') AS recent_pairs,
      coalesce((SELECT json_agg(c ORDER BY day, cohort, source) FROM channels c), '[]') AS channels,
      coalesce((SELECT json_agg(r ORDER BY cohort, source) FROM ratios r), '[]') AS totals,
      coalesce((SELECT json_agg(q ORDER BY day, cohort, question_id) FROM questions q), '[]') AS questions,
      coalesce((SELECT json_agg(r ORDER BY cohort, rank) FROM ranked r WHERE rank <= 5), '[]') AS top_wrong,
      coalesce((SELECT json_agg(q ORDER BY day, cohort, lesson_id, version) FROM quality q), '[]') AS quality`, range)
  return rows[0]
}

async function main() {
  const [command, ...args] = process.argv.slice(2)
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('Thiếu DATABASE_URL.')
  const db = new Client({ connectionString, connectionTimeoutMillis: 5000 })
  try {
    await db.connect()
    await db.query("BEGIN; SET LOCAL TIME ZONE 'Asia/Ho_Chi_Minh'; SET LOCAL lock_timeout = '5s'")
    let result
    if (command === 'migrate' && !args.length) {
      await db.query(await readFile('sql/participation.sql', 'utf8'))
      result = 'Đã chuẩn bị kho phản hồi.'
    } else if (command === 'purge' && !args.length) result = await purge(db)
    else if (command === 'report') result = await report(db, args)
    else if (command === 'issues') result = await issues(db, args)
    else throw new Error(usage)
    await db.query('COMMIT')
    console.log(JSON.stringify(result, null, 2))
  } finally {
    // Khi lỗi, đóng kết nối cũng hủy giao dịch chưa COMMIT.
    await db.end()
  }
}

main().catch(error => {
  const reason = [usage, 'Không tìm thấy báo lỗi.', 'Thiếu DATABASE_URL.'].includes(error.message)
    ? error.message : error.code ?? 'Kiểm tra cấu hình và kết nối kho phản hồi.'
  console.error('Lệnh vận hành thất bại.', reason)
  process.exitCode = 1
})
