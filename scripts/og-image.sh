#!/bin/sh
# Saves app/opengraph-image.png from the /og-card page, so the link preview uses the site's own
# fonts and colors. Needs a production server running: pnpm build && pnpm start -p 3123
set -e
URL="${1:-http://localhost:3123/og-card}"
OUT="$(dirname "$0")/../app/opengraph-image.png"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --window-size=1200,630 --force-device-scale-factor=1 \
  --virtual-time-budget=3000 --screenshot="$OUT" "$URL" 2>/dev/null
echo "saved $OUT"
