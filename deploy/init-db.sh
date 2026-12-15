#!/bin/sh
set -eu
psql -X -v ON_ERROR_STOP=1 -U postgres -d participation <<'SQL'
\getenv ops OPS_PASSWORD
\getenv app APP_PASSWORD
CREATE ROLE operator LOGIN PASSWORD :'ops';
CREATE ROLE learner_api LOGIN PASSWORD :'app';
GRANT CREATE ON DATABASE participation TO operator;
SQL
