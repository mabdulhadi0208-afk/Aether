#!/bin/bash
# Updates Aether on this Mac: recompiles only the Swift files that changed, packs and signs
# the .app, and swaps it into /Applications. If anything fails, the installed app is untouched.
set -euo pipefail
cd "$(dirname "$0")"; SRC="$PWD"; START=$SECONDS
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
xcode-select -p >/dev/null 2>&1 || { echo "Apple's developer tools are missing. Run: xcode-select --install"; exit 1; }
mkdir -p build; source scripts/pack.sh
VER="$(tr -d '[:space:]' < VERSION)"
echo "Updating to Aether $VER..."
swift build
NEW="build/local/Aether.app"; mkdir -p build/local
pack "$(swift build --show-bin-path)/Aether" "$NEW" "$VER" "$SRC"
DEST="/Applications/Aether.app"; STAGE="/Applications/.Aether.new.app"
rm -rf "$STAGE"; ditto "$NEW" "$STAGE"
# -a matters: without it macOS skips the parent process, and Aether itself starts this script.
trap '' HUP PIPE
pkill -a -x Aether 2>/dev/null || true
for i in $(seq 1 15); do pgrep -a -x Aether >/dev/null || break; sleep 0.2; done
pkill -9 -a -x Aether 2>/dev/null || true
rm -rf "$DEST"; mv "$STAGE" "$DEST"
open "$DEST"
echo "Done in $((SECONDS-START))s. Aether $VER is installed and running."
