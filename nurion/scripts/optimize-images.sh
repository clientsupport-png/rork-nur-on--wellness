#!/usr/bin/env bash
# Converts the full-size concept originals in .source-images/ into the WebP files the site ships.
# Usage: scripts/optimize-images.sh            (all originals)
#        scripts/optimize-images.sh door_move  (selected names)
# Output: public/images/<name>.webp (max 1800px on the long edge) and <name>-sm.webp (max 900px).
# Note: public/ files are cached by URL. When an image is regenerated, give it a new name
# and update src/content/imagery.ts rather than overwriting the old file.
# The pictures the site ships today are not this script's direct output: its first run is kept in
# brand/imagery-source, and scripts/regrade-images.py re-tones those into public/images/<name>_warm.webp.
set -euo pipefail

cd "$(dirname "$0")/.."
SRC=".source-images"
OUT="public/images"
mkdir -p "$OUT"

names=("$@")
if [ ${#names[@]} -eq 0 ]; then
  for f in "$SRC"/*.png; do names+=("$(basename "$f" .png)"); done
fi

for name in "${names[@]}"; do
  in="$SRC/$name.png"
  [ -f "$in" ] || { echo "missing $in" >&2; exit 1; }
  ffmpeg -hide_banner -loglevel error -y -i "$in" \
    -vf "scale='if(gt(iw,ih),min(1800,iw),-2)':'if(gt(iw,ih),-2,min(1800,ih))':flags=lanczos" \
    -c:v libwebp -quality 80 -compression_level 6 "$OUT/$name.webp"
  ffmpeg -hide_banner -loglevel error -y -i "$in" \
    -vf "scale='if(gt(iw,ih),min(900,iw),-2)':'if(gt(iw,ih),-2,min(900,ih))':flags=lanczos" \
    -c:v libwebp -quality 76 -compression_level 6 "$OUT/$name-sm.webp"
  echo "$name -> $(du -k "$OUT/$name.webp" | cut -f1)K / $(du -k "$OUT/$name-sm.webp" | cut -f1)K"
done
