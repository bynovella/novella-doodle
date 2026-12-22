#!/usr/bin/env bash
# Prints an ffmpeg to use: the system one, else a static build — imageio-ffmpeg via uv,
# else imageio-ffmpeg in a cached venv, else the ffmpeg-static npm package in a cached folder.
set -euo pipefail
command -v ffmpeg && exit 0
probe='import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'
if command -v uv >/dev/null; then
  uv run -q --no-project --with imageio-ffmpeg python -c "$probe" && exit 0
fi
cache="${XDG_CACHE_HOME:-$HOME/.cache}/pr-doodle"
mkdir -p "$cache"
if command -v python3 >/dev/null; then
  venv="$cache/ffmpeg-venv"
  if [[ -x $venv/bin/python ]] || { python3 -m venv "$venv" >/dev/null 2>&1 && "$venv/bin/python" -m pip install -q imageio-ffmpeg >/dev/null 2>&1; }; then
    "$venv/bin/python" -c "$probe" 2>/dev/null && exit 0
  fi
fi
pkg="$cache/ffmpeg-static/node_modules/ffmpeg-static"
[[ -d $pkg ]] || npm install --prefix "$cache/ffmpeg-static" --no-save --no-audit --no-fund --loglevel=error ffmpeg-static@5 >/dev/null 2>&1
exe=$(node -e 'console.log(require(process.argv[1]))' "$pkg")
# npm 11+ can block the package's install script, which is what downloads the binary, so run it ourselves.
[[ -x $exe ]] || (cd "$pkg" && node install.js >/dev/null)
echo "$exe"
