#!/bin/bash
# Updates Aether on this Mac: recompiles only the Swift files that changed, packs and signs
# the .app, and swaps it into /Applications. If anything fails, the installed app is untouched.
set -euo pipefail
cd "$(dirname "$0")"; SRC="$PWD"; START=$SECONDS
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
xcode-select -p >/dev/null 2>&1 || { echo "Apple's developer tools are missing. Run: xcode-select --install"; exit 1; }
mkdir -p build; source scripts/pack.sh
# Everything this script says is also kept in build/update.log.
exec > >(tee build/update.log) 2>&1
trap 'echo "FAILED at line $LINENO (exit $?)"' ERR
date; ls -ld /Applications/Aether.app 2>/dev/null || true
echo "running before: $(pgrep -a -x Aether | tr '\n' ' ')"
VER="$(tr -d '[:space:]' < VERSION)"
echo "Updating to Aether $VER..."
swift build
NEW="build/local/Aether.app"; mkdir -p build/local
pack "$(swift build --show-bin-path)/Aether" "$NEW" "$VER" "$SRC"

# Swap first and restart after, so a refused swap never leaves you without Aether.
swap() {
  local DIR=$1 DEST="$1/Aether.app" STAGE="$1/.Aether.new.app" OLD="$1/.Aether.old.app"
  mkdir -p "$DIR" && rm -rf "$STAGE" "$OLD" && ditto "$NEW" "$STAGE" || return 1
  if [ -e "$DEST" ]; then mv "$DEST" "$OLD" || { rm -rf "$STAGE"; return 1; }; fi
  if ! mv "$STAGE" "$DEST"; then [ ! -e "$OLD" ] || mv "$OLD" "$DEST"; return 1; fi
  rm -rf "$OLD" || true
}
if swap /Applications; then DEST="/Applications/Aether.app"
elif swap "$HOME/Applications"; then DEST="$HOME/Applications/Aether.app"; echo "macOS did not allow changing /Applications, so Aether is in your own Applications folder."
else echo "Could not install the new version. The old one is still running."; exit 1; fi
echo "installed at $DEST"
# -a matters: without it macOS skips the parent process, and Aether itself starts this script.
trap '' HUP PIPE
pkill -a -x Aether 2>/dev/null || true
for i in $(seq 1 15); do pgrep -a -x Aether >/dev/null || break; sleep 0.2; done
pkill -9 -a -x Aether 2>/dev/null || true
sleep 0.3
for i in 1 2 3; do open "$DEST" && break; sleep 1; done
sleep 1
echo "running after: $(pgrep -a -x Aether | tr '\n' ' ')"
echo "Done in $((SECONDS-START))s. Aether $VER is installed and running."
