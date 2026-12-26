#!/usr/bin/env bash
# Drops every table, the migration ledger included, so that migrations start from nothing.
# Usage: empty-d1.sh --local | empty-d1.sh --env preview --remote
# Any other target is refused: production must never be emptied.
set -euo pipefail

readonly PREVIEW_DATABASE=caromagotchi-preview

target="$*"
if [ "$target" != '--local' ] && [ "$target" != '--env preview --remote' ]; then
  echo "Refused: only '--local' or '--env preview --remote' can be emptied." >&2
  exit 1
fi

api() {
  pnpm --silent --filter @caromagotchi/api exec "$@"
}

d1() {
  # shellcheck disable=SC2086 # One of the two literals above, split on purpose.
  api wrangler d1 execute DB --yes --json $target "$@"
}

if [ "$target" != '--local' ]; then
  # The configured id decides which database is emptied, so its real name is asked for.
  id=$(api node --input-type=module -e "
    import { unstable_readConfig as readConfig } from 'wrangler';
    const { d1_databases } = readConfig({ config: 'wrangler.jsonc', env: 'preview' });
    console.log(d1_databases.find(({ binding }) => binding === 'DB').database_id);
  ")
  name=$(api wrangler d1 list --json | jq -r --arg id "$id" '.[] | select(.uuid == $id) | .name')
  if [ "$name" != "$PREVIEW_DATABASE" ]; then
    echo "Refused: the database is '$name', not '$PREVIEW_DATABASE'." >&2
    exit 1
  fi
fi

tables=$(d1 --command "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'" |
  jq -r '.[0].results[].name')

[ -n "$tables" ] || exit 0

sql='PRAGMA defer_foreign_keys = true;'
for table in $tables; do
  sql+=" DROP TABLE \"$table\";"
done
d1 --command "$sql" >/dev/null
