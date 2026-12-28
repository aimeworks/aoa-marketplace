#!/usr/bin/env bash
# Packs plugins/<id> into dist/<id>-<version>.zip and prints its SHA-256.
set -euo pipefail
cd "$(dirname "$0")/.."
id="${1:?usage: scripts/pack.sh <plugin-id>}"
version="$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version' "plugins/$id/plugin.json")"
out="$PWD/dist/$id-$version.zip"
mkdir -p dist
rm -f "$out"
# Fixed timestamps, order and no extra attributes, so the same files give the same digest.
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT
cp -R "plugins/$id/." "$staging/"
find "$staging" -exec env TZ=UTC touch -t 202001010000 {} +
(cd "$staging" && find . -type f | sed 's#^\./##' | LC_ALL=C sort | TZ=UTC zip -X -q -@ "$out")
echo "$out"
shasum -a 256 "$out" | cut -d' ' -f1
