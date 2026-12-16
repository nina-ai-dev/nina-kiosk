#!/bin/sh
# Each scene's small copy (www/nina/scenes/NAME/N.sm.webp, 600 px wide) beside its full picture (1122x1402): a card's
# background and the side panel's banners are a few hundred pixels wide, and a picture is decoded whole, so on the
# Fire 7 each banner held 6 MB of its GPU (2026-12-16: 57 such pictures in side.html). Run after a scene changes.
set -e
cd "$(dirname "$0")/../www/nina/scenes"
for f in */[0-9]*.webp; do
  case "$f" in *.sm.webp) continue ;; esac
  out="${f%.webp}.sm.webp"
  [ "$out" -nt "$f" ] && continue
  cwebp -quiet -resize 600 0 -q 80 -metadata none "$f" -o "$out"
done
