#!/usr/bin/env bash
# Build on a local filesystem — the vault mount cannot execute esbuild binaries.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
STAGE="${TMPDIR:-/tmp}/scripture-build"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp "$ROOT/package.json" "$ROOT/tsconfig.json" "$ROOT/esbuild.config.mjs" "$STAGE/"
cp -r "$ROOT/src" "$STAGE/"
cp "$ROOT/README.md" "$STAGE/"
mkdir -p "$STAGE/docs"
cp "$ROOT/docs/GUIDE.md" "$STAGE/docs/"
cd "$STAGE"
npm install
npm run build
cp "$STAGE/main.js" "$ROOT/main.js"
echo "Wrote $ROOT/main.js"
