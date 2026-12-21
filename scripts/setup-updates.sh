#!/bin/bash
# Run once on your Mac, inside your clone of the Aether repo.
# Creates the private signing key for updates (kept in your Keychain), saves the public key
# into the repo, and stores the private key as the SPARKLE_ED_KEY secret on GitHub.
set -euo pipefail
cd "$(dirname "$0")/.."
SPARKLE_VER="2.6.4"
if [ ! -x vendor/Sparkle/bin/generate_keys ]; then
  rm -rf vendor/Sparkle && mkdir -p vendor/Sparkle
  curl -fsSL "https://github.com/sparkle-project/Sparkle/releases/download/$SPARKLE_VER/Sparkle-$SPARKLE_VER.tar.xz" | tar -xJ -C vendor/Sparkle
fi
vendor/Sparkle/bin/generate_keys >/dev/null || true
vendor/Sparkle/bin/generate_keys -p > sparkle_public_key.txt
TMPD="$(mktemp -d)"; KEY="$TMPD/key"
vendor/Sparkle/bin/generate_keys -x "$KEY"
if command -v gh >/dev/null 2>&1; then
  gh secret set SPARKLE_ED_KEY -R mabdulhadi0208-afk/Aether < "$KEY"
  echo "Saved the SPARKLE_ED_KEY secret on GitHub."
else
  echo "Install the GitHub CLI (brew install gh), run 'gh auth login', then run this script again."
  rm -rf "$TMPD"; exit 1
fi
rm -rf "$TMPD"
git add sparkle_public_key.txt
git commit -m "Turn on signed auto-updates" && git push
echo "Done. The next build ships with auto-updates."
