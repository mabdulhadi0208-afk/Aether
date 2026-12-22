#!/bin/bash
# Runs Aether on a real desktop and checks that a moving wallpaper is actually on screen.
mkdir -p shots; LOG="$HOME/Library/Application Support/Aether/log.txt"
cat > /tmp/wins.swift <<'S'
import Cocoa
let l = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
for w in l where (w["kCGWindowLayer"] as! Int) < 0 { print("  z", w["kCGWindowOwnerName"] ?? "", w["kCGWindowName"] ?? "", w["kCGWindowLayer"] ?? "") }
S
shot() { # name, env...
  local n=$1; shift; pkill -x Aether; sleep 2; rm -f "$LOG"
  echo "== $n"; open "$@" /Applications/Aether.app || open /Applications/Aether.app; sleep 14
  osascript -e 'tell application "Finder" to close every window' >/dev/null 2>&1
  swift /tmp/wins.swift; screencapture -x shots/$n-1.png; sleep 4; screencapture -x shots/$n-2.png
  cat "$LOG"; for k in 1 2; do sips -c 500 900 shots/$n-$k.png --out /tmp/c$k.png >/dev/null; done; cmp -s /tmp/c1.png /tmp/c2.png && echo "RESULT $n: STILL" || echo "RESULT $n: MOVING"
}
cp -R build/Aether.app /Applications/
defaults write com.dooli.aether firstRun -bool false
defaults write com.dooli.aether settings -string '{"match":false}'
shot old --env AETHER_OLD_LEVEL=1
shot new
defaults write com.dooli.aether settings -string '{"match":false,"pauseBat":true}'
shot battery --env AETHER_FAKE_BATTERY=1
defaults write com.dooli.aether settings -string '{"match":false}'
defaults write com.dooli.aether preset -string '{"id":"w-aurora","name":"Aurora","world":"aurora","params":{}}'
shot aurora
defaults delete com.dooli.aether firstRun; pkill -x Aether; sleep 1; open /Applications/Aether.app; sleep 14; screencapture -x shots/studio.png
ls ~/Library/Logs/DiagnosticReports | grep -i aether || echo "no crash reports"
sips -Z 1000 shots/*.png >/dev/null
