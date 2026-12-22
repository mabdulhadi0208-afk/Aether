# Aether

Free interactive live wallpapers for Mac. 30 touch-reactive worlds in 81 looks, an animated Lock Screen, your own videos and photos, playlists, collections, a creator, per-display wallpapers and smart power saving.

**Download:** [Aether.dmg](https://github.com/mabdulhadi0208-afk/aether/releases/latest/download/Aether.dmg) (Apple silicon and Intel, macOS 13 or later)

First launch: drag Aether to Applications and open it. If macOS blocks it, go to System Settings > Privacy & Security and click Open Anyway. Aether lives in your menu bar.

## Update it on your own Mac

Double-click `Update Aether.command` (or run `bash update.sh`). It recompiles only the Swift files that changed, packs and signs the app, and copies it into /Applications.

After that first run it updates itself: whenever `VERSION` changes in this folder, Aether rebuilds and restarts.

## Make the DMG

`bash build.sh` makes `build/Aether.dmg`. Changing `VERSION` on `main` also publishes it as the latest release for the website's download button.
