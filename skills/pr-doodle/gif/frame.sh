#!/usr/bin/env bash
# Usage: frame.sh <in.gif> <seconds> <out.png>   pulls one frame to check by eye.
set -euo pipefail
"$("$(cd "$(dirname "$0")" && pwd)/ffmpeg-path.sh")" -v error -y -ss "$2" -i "$1" -frames:v 1 "$3"
# ffmpeg can exit 0 with no frame when the time falls in the last frame's hold, so check the file.
[[ -s $3 ]] || { echo "frame.sh: no frame at $2 s (past the last frame?); pick an earlier time" >&2; exit 1; }
echo "$3"
