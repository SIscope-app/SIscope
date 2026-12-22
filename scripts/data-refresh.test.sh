#!/usr/bin/env bash
# Guards for the refresh script. Does not fetch, build, or deploy.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck disable=SC1091
source "$ROOT/scripts/data-refresh.sh"

fail() { echo "FAIL: $*" >&2; exit 1; }

if ! commit_allowed 1 1 1; then fail "a verified deploy should be allowed to commit"; fi
if commit_allowed 1 0 0; then fail "an unverified deploy must not commit"; fi
if commit_allowed 1 1 0; then fail "a deploy whose success stamp was not kept must not commit"; fi
if commit_allowed 1 0 1; then fail "a failed live check must not commit"; fi
if ! commit_allowed 0 0 0; then fail "a local no-deploy run may still commit fetched data"; fi

tmp="$(mktemp -d)"
export PUBLISH_FILE="$tmp/publish.json"
printf '%s\n' '{ "last_success_at": "2026-11-05T12:01:21Z" }' > "$PUBLISH_FILE"
orig="$(cat "$PUBLISH_FILE")"
(
  cd "$ROOT"
  export PUBLISH_FILE SISCOPE_RETRY_SLEEP_S=0
  backup_publish
  stamp_publish >/dev/null
  [ "$(cat "$PUBLISH_FILE")" != "$orig" ] || exit 2
  restore_publish >/dev/null
  [ "$(cat "$PUBLISH_FILE")" = "$orig" ] || exit 3
) || fail "stamp/restore did not put the previous success time back"

repo="$(mktemp -d)"
git -C "$repo" init -q
git -C "$repo" config user.email "test@example.com"
git -C "$repo" config user.name "test"
mkdir -p "$repo/data"
printf '%s\n' '{"last_success_at":"2026-11-05T12:01:21Z"}' > "$repo/data/publish.json"
echo base > "$repo/data/note.txt"
git -C "$repo" add data
git -C "$repo" commit -qm "base"
echo dirty > "$repo/data/note.txt"
set +e
(
  cd "$repo"
  DEPLOY=1
  VERIFY_OK=0
  STAMP_KEPT=0
  COMMIT=1
  commit_snapshot
)
status=$?
set -e
[ "$status" = 1 ] || fail "commit_snapshot should refuse an unverified deploy (got ${status})"
[ "$(git -C "$repo" rev-list --count HEAD)" = 1 ] || fail "refused commit still created a snapshot"
[ -z "$(git -C "$repo" diff --cached --name-only)" ] || fail "refused commit left files staged"

grep -q 'check-snapshot.mjs' "$ROOT/scripts/data-refresh.sh" || fail "refresh must sanity-check the snapshot before deploy"
grep -q 'https://www.siscope.app' "$ROOT/scripts/data-refresh.sh" || fail "live checks must cover www as well as the apex"
grep -q 'https://siscope.siscope.workers.dev' "$ROOT/scripts/data-refresh.sh" || fail "live checks must compare workers.dev while the new version propagates"
grep -q 's-maxage=31536000' "$ROOT/scripts/data-refresh.sh" || fail "live checks must reject a year-long HTML cache"
grep -q 'last_success_at' "$ROOT/scripts/data-refresh.sh" || fail "live checks must confirm the public API success time"
grep -q 'wait_for_deploy' "$ROOT/scripts/data-refresh.sh" || fail "live checks must wait for the new deployment to propagate"
grep -q 'immutable' "$ROOT/scripts/data-refresh.sh" || fail "live checks must confirm hashed assets stay immutable"
grep -q '.open-next/assets/_headers' "$ROOT/scripts/data-refresh.sh" || fail "refresh must confirm OpenNext copied public/_headers into the asset directory"
grep -q 'Every source failed' "$ROOT/data-pipeline/run_all.sh" || fail "a refresh where every source failed must stop"
grep -q 'custom-worker.ts' "$ROOT/wrangler.jsonc" || fail "the worker entry must rewrite OpenNext HTML cache headers"
grep -q '/_next/static' "$ROOT/public/_headers" || fail "hashed static assets need an immutable Cache-Control rule"

wait_dir="$(mktemp -d)"
printf '%s\n' '{"last_success_at":"2026-12-22T17:42:08Z"}' > "$wait_dir/publish.json"
cat > "$wait_dir/curl" <<'EOF'
#!/usr/bin/env bash
url="${@: -1}"
case "$url" in
  *workers.dev*) printf '%s\n' '{"last_success_at":"2026-12-22T17:42:08Z"}' ;;
  *)
    nfile="${SISCOPE_TEST_CURL_COUNT:?}"
    n=0
    [ -f "$nfile" ] && n="$(cat "$nfile")"
    n=$((n + 1))
    printf '%s\n' "$n" > "$nfile"
    if [ "$n" -lt 3 ]; then
      printf '%s\n' '{"last_success_at":"2026-12-22T05:42:43Z"}'
    else
      printf '%s\n' '{"last_success_at":"2026-12-22T17:42:08Z"}'
    fi
    ;;
esac
EOF
chmod +x "$wait_dir/curl"
(
  export PATH="$wait_dir:$PATH"
  export PUBLISH_FILE="$wait_dir/publish.json"
  export SISCOPE_LIVE_WAIT_S=5
  export SISCOPE_LIVE_WAIT_SLEEP_S=0
  export SISCOPE_TEST_CURL_COUNT="$wait_dir/count"
  wait_for_deploy
) || fail "wait_for_deploy should succeed once the new success time is served"

timeout_dir="$(mktemp -d)"
printf '%s\n' '{"last_success_at":"2026-12-22T17:42:08Z"}' > "$timeout_dir/publish.json"
cat > "$timeout_dir/curl" <<'EOF'
#!/usr/bin/env bash
printf '%s\n' '{"last_success_at":"2026-12-22T05:42:43Z"}'
EOF
chmod +x "$timeout_dir/curl"
set +e
(
  export PATH="$timeout_dir:$PATH"
  export PUBLISH_FILE="$timeout_dir/publish.json"
  export SISCOPE_LIVE_WAIT_S=0
  export SISCOPE_LIVE_WAIT_SLEEP_S=0
  wait_for_deploy
)
timeout_status=$?
set -e
[ "$timeout_status" = 1 ] || fail "wait_for_deploy should fail when the new success time never appears (got ${timeout_status})"

if [ -f "$ROOT/.open-next/assets/_headers" ]; then
  (cd "$ROOT" && assert_deploy_artifacts) || fail "assert_deploy_artifacts should pass after an OpenNext build"
else
  grep -q 'custom-worker.ts' "$ROOT/wrangler.jsonc" || fail "wrangler main must stay custom-worker.ts"
  grep -q '/_next/static' "$ROOT/public/_headers" || fail "hashed static assets need an immutable Cache-Control rule"
fi

echo "data-refresh guards passed"
