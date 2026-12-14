#!/bin/sh
set -eu

FILE=${1:-$(ls -t backups/waken-*.dump | head -n 1)}
DB=waken_restore

pg() { docker compose -f docker-compose.dev.yml exec -T postgres "$@"; }

trap 'pg dropdb -U waken --if-exists "$DB"' EXIT
pg dropdb -U waken --if-exists "$DB"
pg createdb -U waken "$DB"
pg pg_restore -U waken -d "$DB" --no-owner --exit-on-error < "$FILE"

echo "$FILE restored:"
pg psql -U waken -d "$DB" -tA -c "
  SELECT 'worlds ' || count(*) FROM worlds UNION ALL
  SELECT 'members ' || count(*) FROM world_members UNION ALL
  SELECT 'players ' || count(*) FROM player_data UNION ALL
  SELECT 'world states ' || count(*) FROM world_state"
