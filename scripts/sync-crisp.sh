#!/bin/sh
# Copies CRISP's artifacts from a horizon-loop/crisp checkout into public/products/crisp/: the skill download
# (web/crisp-skill.zip, built by plugin/build.py) and the benchmark results (site/data.json, built by site/build_data.py)
# that /products/crisp/benchmark/ fetches. The pages themselves live in this repo (products/crisp/).
# The deploy workflow runs it on a fresh checkout; locally: sh scripts/sync-crisp.sh <crisp checkout>.
set -eu
src="${1:?usage: sh scripts/sync-crisp.sh <path to a horizon-loop/crisp checkout>}"
dst="$(dirname "$0")/../public/products/crisp"
rm -rf "$dst"
mkdir -p "$dst"
cp "$src/web/crisp-skill.zip" "$src/site/data.json" "$dst/"
# The commit it came from; the deploy workflow compares it with the live copy to skip a redeploy with nothing new.
git -C "$src" rev-parse HEAD > "$dst/crisp-sha.txt"
echo "public/products/crisp: crisp-skill.zip, data.json from $(cut -c1-10 "$dst/crisp-sha.txt")"
