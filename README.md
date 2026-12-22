# Aether

Free interactive live wallpapers for Mac. Eight touch-reactive worlds, your own videos and photos, playlists, collections, a creator, per-display wallpapers and smart power saving.

**Download:** [Aether.dmg](https://github.com/mabdulhadi0208-afk/aether/releases/latest/download/Aether.dmg) (Apple silicon and Intel, macOS 13 or later)

First launch: drag Aether to Applications and open it. If macOS blocks it, go to System Settings > Privacy & Security and click Open Anyway. Aether lives in your menu bar.

## Build it yourself

```bash
bash build.sh
```

Compiles from `Sources/main.swift`, bundles `web/`, signs the app, installs it to /Applications and makes `build/Aether.dmg`.

Every push to `main` builds the DMG on GitHub Actions and publishes it as the latest release.
