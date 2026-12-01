#!/bin/sh
# Copies CRISP's built site (horizon-loop/crisp, web/) to public/products/crisp/, served at horizonloop.com/products/crisp/.
# The deploy workflow runs it on a fresh checkout of horizon-loop/crisp; locally: sh scripts/sync-crisp.sh <crisp checkout>.
set -eu
src="${1:?usage: sh scripts/sync-crisp.sh <path to a horizon-loop/crisp checkout>}"
dst="$(dirname "$0")/../public/products/crisp"
rm -rf "$dst"
mkdir -p "$dst"
rsync -a --exclude '*.src.html' --exclude 'README.md' "$src/web/" "$dst/"
# The commit it came from; the deploy workflow compares it with the live copy to skip a redeploy with nothing new.
git -C "$src" rev-parse HEAD > "$dst/crisp-sha.txt"
echo "public/products/crisp: $(find "$dst" -type f | wc -l | tr -d ' ') files from $(cat "$dst/crisp-sha.txt" | cut -c1-10)"
