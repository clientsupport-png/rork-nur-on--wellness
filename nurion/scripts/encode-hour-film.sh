#!/usr/bin/env bash
set -euo pipefail

# Use the original Hour film as input; only this web playback rendition ships with the site.
input=${1:?Usage: bash nurion/scripts/encode-hour-film.sh /path/to/original.mp4}
output="$(dirname "${BASH_SOURCE[0]}")/../src/assets/nurion-hour-avc-v1.mp4"
mkdir -p "$(dirname "$output")"

# Keep the scene timings and Rec.709 grade; use 8-bit AVC and put the index before the frames.
ffmpeg -hide_banner -loglevel error -n -i "$input" -map 0:v:0 -an \
  -vf 'scale=1600:900:flags=lanczos,format=yuv420p' -c:v libx264 -preset slow \
  -profile:v main -level:v 4.0 -crf 22 -maxrate 2300k -bufsize 4600k \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -movflags +faststart "$output"
