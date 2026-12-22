#!/usr/bin/env bash
# Usage: [THEME=comic] render-comic.sh <scene.js> <out.png> [panels]
# panels 1–6 (default 4): 1 → 900×500, 2 → 1200×500, 3 → 1500×500 (one row); 4 → 1200×900 (2×2);
# 5, 6 → 1500×900 (3 wide, two rows). Renders the scene once (t=0) to a PNG at 2x.
# W=1080 H=1350 sets a custom canvas (e.g. a social post) for scenes that place their own panels.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)" gif="$(cd "$(dirname "$0")/../gif" && pwd)"
scene="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
out=$2 panels=${3:-4}
case $panels in
  1) w=900 h=500 ;;
  2) w=1200 h=500 ;;
  3) w=1500 h=500 ;;
  4) w=1200 h=900 ;;
  5 | 6) w=1500 h=900 ;;
  *) echo "render-comic.sh: panels must be 1–6" >&2; exit 1 ;;
esac
w=${W:-$w} h=${H:-$h}
mkdir -p "$(dirname "$out")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat >"$work/page.html" <<HTML
<!doctype html><html><head><meta charset="utf-8"></head><body>
<script>window.STAGE_W = $w; window.STAGE_H = $h; window.COMIC_PANELS = $panels; window.STAGE_THEME = "${THEME:-sketch}";</script>
<script src="file://$gif/pieces.js"></script>
<script src="file://$here/comic.js"></script>
<script src="file://$scene"></script>
<script>window.setTime(0)</script>
</body></html>
HTML
mkdir "$work/frames"
SCALE=${SCALE:-2} node "$gif/render-frames.mjs" "$work/page.html" "$work/frames" 0 1 "$w" "$h" >/dev/null
cp "$work/frames/f00000.png" "$out"
echo "$out ($(du -h "$out" | cut -f1 | tr -d ' '))"
