#!/bin/bash
# Rebuilds Aether from the Swift source, bundles Sparkle (the Backdrop-style updater),
# signs the .app, makes the DMG, and (outside CI) installs it to /Applications.
set -euo pipefail
cd "$(dirname "$0")"
APP="build/Aether.app"
VERSION="${VERSION:-1.0.0}"
BUILD="${BUILD:-1}"
SPARKLE_VER="2.6.4"
FEED="https://github.com/mabdulhadi0208-afk/Aether/releases/latest/download/appcast.xml"
if [ ! -d vendor/Sparkle/Sparkle.framework ]; then
  echo "Fetching Sparkle $SPARKLE_VER..."
  rm -rf vendor/Sparkle && mkdir -p vendor/Sparkle
  curl -fsSL "https://github.com/sparkle-project/Sparkle/releases/download/$SPARKLE_VER/Sparkle-$SPARKLE_VER.tar.xz" | tar -xJ -C vendor/Sparkle
fi
echo "Building Aether $VERSION ($BUILD)..."
rm -rf build && mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$APP/Contents/Frameworks"
for A in arm64 x86_64; do
  swiftc -O -swift-version 5 -target $A-apple-macos13.0 \
    -F vendor/Sparkle -framework Sparkle -Xlinker -rpath -Xlinker @executable_path/../Frameworks \
    -framework Cocoa -framework WebKit -framework ServiceManagement -framework IOKit \
    Sources/main.swift -o "build/Aether-$A"
done
lipo -create build/Aether-arm64 build/Aether-x86_64 -output "$APP/Contents/MacOS/Aether"
ditto vendor/Sparkle/Sparkle.framework "$APP/Contents/Frameworks/Sparkle.framework"
cp Info.plist "$APP/Contents/Info.plist"
PB=/usr/libexec/PlistBuddy
$PB -c "Set :CFBundleShortVersionString $VERSION" -c "Set :CFBundleVersion $BUILD" "$APP/Contents/Info.plist"
PUBKEY="$(tr -d '[:space:]' < sparkle_public_key.txt 2>/dev/null || true)"
if [ -n "$PUBKEY" ]; then
  $PB -c "Add :SUPublicEDKey string $PUBKEY" -c "Add :SUFeedURL string $FEED" \
      -c "Add :SUEnableAutomaticChecks bool true" -c "Add :SUScheduledCheckInterval integer 21600" \
      -c "Add :SUAllowsAutomaticUpdates bool true" "$APP/Contents/Info.plist"
else
  echo "No sparkle_public_key.txt yet, so this build ships without auto-updates. Run scripts/setup-updates.sh once."
fi
cp -R web "$APP/Contents/Resources/web"
cp menubar.png "$APP/Contents/Resources/menubar.png"
ICON=build/AppIcon.iconset; mkdir -p "$ICON"
for s in 16 32 128 256 512; do
  sips -z $s $s icon.png --out "$ICON/icon_${s}x${s}.png" >/dev/null
  d=$((s*2)); sips -z $d $d icon.png --out "$ICON/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICON" -o "$APP/Contents/Resources/AppIcon.icns"
codesign --force --deep --sign - "$APP"
# Styled installer window: background art, icon layout and volume icon (see dmg/settings.py)
[ -x vendor/venv/bin/dmgbuild ] || { python3 -m venv vendor/venv && vendor/venv/bin/pip install -q dmgbuild; }
rm -f build/Aether.dmg
vendor/venv/bin/dmgbuild -s dmg/settings.py Aether build/Aether.dmg
if [ -n "${CI:-}" ]; then echo "Built build/Aether.dmg"; exit 0; fi
pkill -x Aether 2>/dev/null || true
sleep 0.5
rm -rf /Applications/Aether.app && cp -R "$APP" /Applications/
open /Applications/Aether.app
echo "Done. Installed /Applications/Aether.app and made build/Aether.dmg"
