-- Sau migrate hoặc restore. Chỉ operator đọc báo cáo và đổi trạng thái lỗi.
BEGIN;
GRANT USAGE ON SCHEMA participation TO learner_api;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA participation TO learner_api;
GRANT SELECT, INSERT, DELETE ON participation.events TO learner_api;
GRANT SELECT, INSERT, UPDATE ON participation.limits, participation.erased TO learner_api;
GRANT INSERT (request_id, cohort, lesson_id, version, card_id, question_id, kind),
      SELECT (state, request_id) ON participation.issues TO learner_api;
COMMIT;
