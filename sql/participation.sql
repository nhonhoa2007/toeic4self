-- PostgreSQL 15+. Chạy trong giao dịch của lệnh migrate.
CREATE SCHEMA IF NOT EXISTS participation;
CREATE TABLE IF NOT EXISTS participation.issues (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id uuid UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  cohort text NOT NULL CHECK (cohort IN ('internal', 'closed', 'public')),
  lesson_id text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  card_id text,
  question_id text,
  kind text NOT NULL CHECK (kind IN ('answer','translation','explanation','typo','technical','other')),
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open','confirmed','fixed','dismissed')),
  blocking boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS participation.events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  day date GENERATED ALWAYS AS ((received_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) STORED,
  browser_hash bytea NOT NULL,
  session_id uuid NOT NULL,
  cohort text NOT NULL CHECK (cohort IN ('closed','public')),
  source text NOT NULL CHECK (source IN ('community','video','anki','origin')),
  kind text NOT NULL CHECK (kind IN ('lesson_started','answer_submitted','review_answered',
    'explanation_opened','lesson_completed','issue_reported','deck_downloaded')),
  lesson_id text,
  version integer CHECK (version > 0),
  card_id text,
  question_id text,
  variant text CHECK (variant IN ('A','B')),
  correct boolean,
  guessed boolean,
  first_start boolean NOT NULL,
  first_miss boolean NOT NULL,
  UNIQUE NULLS NOT DISTINCT (browser_hash, cohort, session_id, kind, lesson_id, version, card_id, question_id)
);
CREATE INDEX IF NOT EXISTS events_by_day ON participation.events (day);
CREATE INDEX IF NOT EXISTS events_by_browser ON participation.events (browser_hash, cohort, received_at);

-- Chặn các yêu cầu đang truyền ghi lại sự kiện sau khi đã xóa.
CREATE TABLE IF NOT EXISTS participation.erased (
  digest bytea PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS participation.limits (
  action text PRIMARY KEY CHECK (action IN ('issue','event','erase')),
  minute timestamptz NOT NULL,
  total integer NOT NULL
);

-- Một phiên đầu phải có đủ 5 câu A khác nhau, có mở lời giải và chưa ngắt 30 phút.
CREATE OR REPLACE VIEW participation.outcomes AS
WITH steps AS (
  SELECT s.id AS start_id, e.kind, e.question_id, e.variant, e.received_at, e.id,
    e.received_at - lag(e.received_at) OVER (PARTITION BY s.id ORDER BY e.received_at, e.id) AS gap
  FROM participation.events s JOIN participation.events e
    USING (cohort, browser_hash, session_id, lesson_id, version)
  WHERE s.first_start AND (e.received_at,e.id) >= (s.received_at,s.id)
), sessions AS (
  SELECT *, count(*) FILTER (WHERE gap >= interval '30 minutes')
    OVER (PARTITION BY start_id ORDER BY received_at,id) AS breaks
  FROM steps
), completed AS (
  SELECT start_id FROM sessions WHERE breaks = 0 GROUP BY start_id
  HAVING count(DISTINCT question_id) FILTER (WHERE kind = 'answer_submitted' AND variant = 'A') = 5
     AND bool_or(kind = 'explanation_opened' AND variant = 'A' AND question_id IS NOT NULL)
)
  SELECT e.*, c.start_id IS NOT NULL AS finished,
    e.day + 7 < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS mature,
    c.start_id IS NOT NULL AND EXISTS (
      SELECT FROM participation.events d WHERE d.cohort = e.cohort AND d.browser_hash = e.browser_hash
        AND d.kind IN ('answer_submitted', 'review_answered') AND d.day = e.day + 7
    ) AS returned,
    b.day BETWEEN e.day + 1 AND e.day + 7 AS tried, b.correct AND NOT b.guessed AS reused
  FROM participation.events e LEFT JOIN completed c ON c.start_id = e.id
  LEFT JOIN LATERAL (
    -- Chỉ lần B đầu tiên đủ điều kiện; đã xem B trước A sai thì không tính lại.
    SELECT r.day,r.correct,r.guessed FROM participation.events r
    WHERE e.first_miss AND r.cohort = e.cohort AND r.browser_hash = e.browser_hash
      AND r.lesson_id = e.lesson_id AND r.version = e.version AND r.card_id = e.card_id
      AND r.kind = 'review_answered'
    ORDER BY r.received_at,r.id LIMIT 1
  ) b ON true;

CREATE OR REPLACE VIEW participation.live_daily AS
SELECT day, cohort, source, lesson_id, version, card_id, question_id, variant,
  CASE WHEN grouping(source) = 0 THEN 'channel'
       WHEN grouping(question_id) = 0 THEN 'question' ELSE 'version' END AS dimension,
  count(*) FILTER (WHERE first_start) AS starts,
  count(*) FILTER (WHERE finished) AS completions,
  count(*) FILTER (WHERE mature AND finished) AS eligible_d7,
  count(*) FILTER (WHERE mature AND returned) AS returned_d7,
  count(*) FILTER (WHERE mature AND first_miss) AS missed_pairs,
  count(*) FILTER (WHERE mature AND tried) AS tried_b,
  count(*) FILTER (WHERE mature AND tried AND reused) AS reused_b,
  count(DISTINCT browser_hash) FILTER (WHERE mature AND tried) AS reviewers,
  count(*) FILTER (WHERE correct IS NOT NULL) AS answers,
  count(*) FILTER (WHERE NOT correct) AS wrong,
  count(*) FILTER (WHERE correct AND guessed) AS guessed_right,
  count(*) FILTER (WHERE kind = 'deck_downloaded') AS downloads,
  count(*) FILTER (WHERE kind = 'issue_reported') AS reported
FROM participation.outcomes
GROUP BY day, cohort, GROUPING SETS ((source), (lesson_id,version), (lesson_id,version,card_id,question_id,variant))
HAVING grouping(source) = 0 OR (grouping(question_id) = 1 AND lesson_id IS NOT NULL)
  OR (question_id IS NOT NULL AND count(correct) > 0);

CREATE TABLE IF NOT EXISTS participation.archive (LIKE participation.live_daily);
CREATE OR REPLACE VIEW participation.daily AS
  SELECT * FROM participation.archive UNION ALL SELECT * FROM participation.live_daily;
