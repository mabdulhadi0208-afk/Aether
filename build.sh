#!/bin/bash
# Rebuilds Aether from the Swift source, packs and signs the .app, installs it to /Applications and makes a DMG.
set -euo pipefail
cd "$(dirname "$0")"
APP="build/Aether.app"
echo "Building Aether..."
rm -rf build && mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O -swift-version 5 -target arm64-apple-macos13.0 \
  -framework Cocoa -framework WebKit -framework AVFoundation -framework ServiceManagement -framework IOKit \
  Sources/main.swift -o "$APP/Contents/MacOS/Aether"
cp Info.plist "$APP/Contents/Info.plist"
cp -R web "$APP/Contents/Resources/web"
ICON=build/AppIcon.iconset; mkdir -p "$ICON"
for s in 16 32 128 256 512; do
  sips -z $s $s icon.png --out "$ICON/icon_${s}x${s}.png" >/dev/null
  d=$((s*2)); sips -z $d $d icon.png --out "$ICON/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICON" -o "$APP/Contents/Resources/AppIcon.icns"
codesign --force --deep --sign - "$APP"
rm -rf build/dmg build/Aether.dmg && mkdir -p build/dmg && cp -R "$APP" build/dmg/ && ln -s /Applications build/dmg/Applications
hdiutil create -volname Aether -srcfolder build/dmg -ov -format UDZO build/Aether.dmg >/dev/null
if [ -n "${CI:-}" ]; then echo "Built build/Aether.dmg"; exit 0; fi
pkill -x Aether 2>/dev/null || true
sleep 0.5
rm -rf /Applications/Aether.app && cp -R "$APP" /Applications/
open /Applications/Aether.app
echo "Done. Installed /Applications/Aether.app and made build/Aether.dmg"
