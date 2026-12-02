#!/bin/sh
# Builds the zip to upload to the Chrome Web Store: only the files the extension runs on.
set -e
cd "$(dirname "$0")"
VERSION=$(node -p "require('./manifest.json').version")
mkdir -p dist
OUT="dist/chat-dates-$VERSION.zip"
rm -f "$OUT"
zip -q -X "$OUT" manifest.json sniff.js content.js content.css background.js popup.html popup.js \
  icons/icon16.png icons/icon48.png icons/icon128.png
echo "Built $OUT"
unzip -l "$OUT"
