#!/usr/bin/env bash
# نشر المتجر: يعمل قاعدة البيانات لو مش موجودة، يطبّق الجداول، يزرع المنتجات، وينشر على Cloudflare.
# التشغيل:  CLOUDFLARE_API_TOKEN=... ./deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

PROJECT="store-lab"
DB="store-lab"

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "محتاج CLOUDFLARE_API_TOKEN في البيئة." >&2
  exit 1
fi

[ -d node_modules ] || npm install --no-audit --no-fund

db_id() {
  npx wrangler d1 list --json 2>/dev/null \
    | jq -r --arg n "$DB" '.[] | select(.name == $n) | .uuid' | head -1
}

DB_ID="$(db_id || true)"
if [ -z "${DB_ID:-}" ]; then
  echo "== بنعمل قاعدة البيانات $DB =="
  npx wrangler d1 create "$DB" >/dev/null
  DB_ID="$(db_id || true)"
fi
if [ -z "${DB_ID:-}" ]; then
  echo "معرفتش أعمل قاعدة البيانات." >&2
  exit 1
fi
echo "== قاعدة البيانات: $DB_ID =="

if ! grep -q "$DB_ID" wrangler.toml; then
  sed -i.bak "s|^database_id = .*|database_id = \"$DB_ID\"|" wrangler.toml
  rm -f wrangler.toml.bak
  echo "== اتحدّث database_id في wrangler.toml =="
fi

echo "== بنطبّق الجداول =="
npx wrangler d1 execute "$DB" --remote --file=./schema.sql -y >/dev/null

echo "== بنرقّي الجداول لو ناقص أعمدة =="
node scripts/migrate.mjs

echo "== بنزرع المنتجات التجريبية (لو مش موجودة) =="
npx wrangler d1 execute "$DB" --remote --file=./seed.sql -y >/dev/null

if ! npx wrangler pages project list 2>/dev/null | grep -q "$PROJECT"; then
  echo "== بنعمل مشروع Pages: $PROJECT =="
  npx wrangler pages project create "$PROJECT" --production-branch=main || true
  if ! npx wrangler pages project list 2>/dev/null | grep -q "$PROJECT"; then
    echo "معرفتش أعمل مشروع Pages. اعمله من اللوحة مرة واحدة، وبعدها شغّل السكريبت تاني." >&2
    exit 1
  fi
fi

echo "== بننشر =="
npx wrangler pages deploy --branch main --commit-dirty=true
