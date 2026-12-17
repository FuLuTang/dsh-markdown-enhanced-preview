#!/usr/bin/env bash
# Publish to the public npm registry (registry.npmjs.org).
#
# Usage:
#   ./scripts/publish-npm.sh              # real publish
#   ./scripts/publish-npm.sh --dry-run    # build, test, pack, and dry-run publish
#   NPM_OTP=123456 ./scripts/publish-npm.sh   # when npm asks for a 2FA code
#
# The machine's ~/.npmrc points at an internal read-only mirror, so this script
# always names the public registry and keeps the npm cache inside the workspace.
set -euo pipefail

REGISTRY="https://registry.npmjs.org"

export npm_config_cache="$PWD/.npm-cache"
export npm_config_logs_dir="$PWD/.npm-cache/_logs"
mkdir -p "$npm_config_cache"

DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1

cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
NAME=$(node -p "require('./package.json').name")
TGZ="$NAME-$VERSION.tgz"
echo "==> $NAME@$VERSION -> $REGISTRY"

if [ "$DRY" -eq 0 ]; then
  echo "==> Login check"
  if ! ME=$(npm whoami --registry "$REGISTRY" 2>/dev/null); then
    echo "!! Not logged in to the public registry. Run:"
    echo "     npm login --registry $REGISTRY"
    exit 1
  fi
  echo "    logged in as $ME"

  if npm view "$NAME" name --registry "$REGISTRY" >/dev/null 2>&1; then
    echo "==> Existing package check"
    OWNERS=$(npm view "$NAME" maintainers --json --registry "$REGISTRY" 2>/dev/null || echo '[]')
    if ! printf '%s' "$OWNERS" | node -e '
      let s = ""
      process.stdin.on("data", d => s += d).on("end", () => {
        try {
          const raw = JSON.parse(s)
          const list = Array.isArray(raw) ? raw : (raw ? [raw] : [])
          // `npm view maintainers --json` returns strings like "name <email>";
          // some npm versions return objects with a name field instead.
          const names = list.map(m => typeof m === "string"
            ? m.trim().split(/\s+/)[0]
            : (m && typeof m.name === "string" ? m.name : ""))
          process.exit(names.includes(process.argv[1]) ? 0 : 1)
        } catch { process.exit(1) }
      })
    ' "$ME"; then
      echo "!! $NAME already exists on npm and $ME is not one of its maintainers."
      echo "    Refusing to publish over another author's package."
      exit 1
    fi
    echo "    $ME is a maintainer"
  fi
fi

echo "==> Build + test"
npm run build
npm test

echo "==> Pack"
rm -f "$TGZ"
npm pack --registry "$REGISTRY" >/dev/null
echo "    $(ls -la "$TGZ" | awk '{print $5}') bytes"

if [ "$DRY" -eq 1 ]; then
  echo "==> Dry run: npm publish --dry-run"
  npm publish "./$TGZ" --registry "$REGISTRY" --access public --dry-run
  rm -f "$TGZ"
  echo "Dry run finished; nothing was published."
  exit 0
fi

if npm view "$NAME@$VERSION" version --registry "$REGISTRY" >/dev/null 2>&1; then
  echo "!! $NAME@$VERSION already exists on npm; bump version first."
  echo "   A version waiting in npm's staged-publishing queue also counts as existing:"
  echo "     npx npm@latest stage list $NAME"
  exit 1
fi

echo "==> Publish"
PUBLISH_LOG="$npm_config_logs_dir/publish-last.log"
PUBLISH_ARGS=("./$TGZ" --registry "$REGISTRY" --access public)
if [ -n "${NPM_OTP:-}" ]; then
  PUBLISH_ARGS+=(--otp "$NPM_OTP")
fi
if ! npm publish "${PUBLISH_ARGS[@]}" 2>&1 | tee "$PUBLISH_LOG"; then
  if grep -Eqi "one-time password|EOTP" "$PUBLISH_LOG"; then
    echo "!! npm requires a one-time password (2FA) for publishing."
    echo "   Re-run with a fresh code from your authenticator:"
    echo "     NPM_OTP=123456 ./scripts/publish-npm.sh"
    exit 1
  fi
  echo "!! npm publish returned non-zero"
  echo "   A 409 'Cannot publish over previously staged version' means the version is in"
  echo "   npm's staged-publishing queue and needs approval with 2FA:"
  echo "     npx npm@latest stage list $NAME"
  echo "   The verification below waits for registry visibility if approval is pending."
fi

# New packages can take a while to appear. Verify the exact version, never the
# dist-tag: latest stays on the previous version until the new one is indexed.
VALIDATING=0
if grep -Eqi "being processed|may take a few minutes" "$PUBLISH_LOG"; then
  VALIDATING=1
  WAIT_ITERATIONS=120   # 20 minutes at 10s
  echo "==> npm accepted the upload and is still processing it; verification may take up to 20 minutes"
else
  WAIT_ITERATIONS=18    # 3 minutes at 10s
  echo "==> Verify $NAME@$VERSION on the registry (up to 3 minutes)"
fi
HAS_VERSION=0
for i in $(seq 1 "$WAIT_ITERATIONS"); do
  HAS_VERSION=$(curl -sf "https://registry.npmjs.org/$NAME" | node -e '
    let s = ""
    process.stdin.on("data", d => s += d).on("end", () => {
      try {
        const j = JSON.parse(s)
        process.stdout.write(j.versions[process.argv[1]] ? "1" : "0")
      } catch { process.stdout.write("0") }
    })' "$VERSION" 2>/dev/null || echo 0)
  [ "$HAS_VERSION" = "1" ] && break
  if [ $(( (i - 1) % 6 )) -eq 0 ]; then
    echo "    version $VERSION is not visible yet; npm may still be validating (check $i/$WAIT_ITERATIONS)"
  fi
  sleep 10
done
if [ "$HAS_VERSION" != "1" ]; then
  echo "!! $VERSION is still not visible; do not treat this as a confirmed publish."
  echo "   npm may still be validating a first publication. Check again later:"
  echo "     npm view $NAME@$VERSION version --registry $REGISTRY"
  echo "   If npm reported a staged-publishing 409, approve the version with:"
  echo "     npx npm@latest stage list $NAME"
  exit 1
fi

curl -s "https://registry.npmjs.org/$NAME" | node -e '
let s = ""
process.stdin.on("data", d => s += d).on("end", () => {
  const j = JSON.parse(s)
  console.log("    dist-tags.latest =", j["dist-tags"].latest)
  console.log("    tarball          =", j.versions[process.argv[1]].dist.tarball)
})' "$VERSION"

echo "==> Compare the registry tarball with the local package"
LOCAL_SHA=$(sha256sum "$TGZ" | cut -d' ' -f1)
TB=$(curl -s "https://registry.npmjs.org/$NAME" | node -e '
let s = ""
process.stdin.on("data", d => s += d).on("end", () => {
  const j = JSON.parse(s)
  process.stdout.write(j.versions[process.argv[1]].dist.tarball)
})' "$VERSION")
curl -sL -o "$TGZ.fromregistry" "$TB"
REG_SHA=$(sha256sum "$TGZ.fromregistry" | cut -d' ' -f1)
rm -f "$TGZ.fromregistry"
echo "    local    $LOCAL_SHA"
echo "    registry $REG_SHA"
test "$LOCAL_SHA" = "$REG_SHA" || { echo "!! registry tarball differs from the local package"; exit 1; }
echo "    match OK"
echo
echo "Published: https://www.npmjs.com/package/$NAME/v/$VERSION"
