#!/usr/bin/env bash
# Usage: [W=1400 H=800] [THEME=comic] render-gif.sh <scene.js> <out.gif> [seconds] [fps]
# W×H is the canvas (default 1200×620). THEME=comic draws the colorful comic book instead of the default hand-drawn sketch. seconds defaults to the scene's length(…) (else 8); fps defaults to 12.
# Holds the last frame 3 s, loops forever.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
scene="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
out=$2 secs=${3:-auto} fps=${4:-12} w=${W:-1200} h=${H:-620}
# The comic theme's flat fills need a bigger palette than the two-tone sketch.
colors=64; [[ ${THEME:-} == comic ]] && colors=128
mkdir -p "$(dirname "$out")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat >"$work/page.html" <<HTML
<!doctype html><html><head><meta charset="utf-8"></head><body>
<script>window.STAGE_W = $w; window.STAGE_H = $h; window.STAGE_THEME = "${THEME:-sketch}";</script>
<script src="file://$here/pieces.js"></script>
<script src="file://$scene"></script>
<script>window.setTime(0)</script>
</body></html>
HTML
mkdir "$work/frames"
ffmpeg=$("$here/ffmpeg-path.sh")
node "$here/render-frames.mjs" "$work/page.html" "$work/frames" "$secs" "$fps" "$w" "$h" >/dev/null
"$ffmpeg" -v error -y -framerate "$fps" -i "$work/frames/f%05d.png" \
  -vf "tpad=stop_mode=clone:stop_duration=3,split[a][b];[a]palettegen=max_colors=$colors:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" \
  -loop 0 "$out"
echo "$out ($(du -h "$out" | cut -f1 | tr -d ' '))"
