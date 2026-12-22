#!/bin/bash
# Makes build/Aether.dmg, the download for other people (Apple silicon and Intel).
# To update Aether on your own Mac, use update.sh.
set -euo pipefail
cd "$(dirname "$0")"
VER="$(tr -d '[:space:]' < VERSION)"; APP="build/Aether.app"
mkdir -p build; source scripts/pack.sh
for A in arm64 x86_64; do
  swiftc -O -swift-version 5 -target $A-apple-macos13.0 Sources/Aether/*.swift -o "build/Aether-$A"
done
lipo -create build/Aether-arm64 build/Aether-x86_64 -output build/Aether-bin
pack build/Aether-bin "$APP" "$VER" ""
# Styled installer window: background art, icon layout and volume icon (see dmg/settings.py)
[ -x vendor/venv/bin/dmgbuild ] || { python3 -m venv vendor/venv && vendor/venv/bin/pip install -q dmgbuild; }
rm -f build/Aether.dmg
vendor/venv/bin/dmgbuild -s dmg/settings.py Aether build/Aether.dmg
echo "Built build/Aether.dmg"
