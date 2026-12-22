# Shared by update.sh and build.sh: pack <binary> <app> <version> <source folder or empty>
pack() {
  local BIN=$1 APP=$2 VER=$3 SRC=$4 C="$2/Contents"
  rm -rf "$APP"; mkdir -p "$C/MacOS" "$C/Resources"
  cp "$BIN" "$C/MacOS/Aether"; cp Info.plist "$C/Info.plist"
  /usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $VER" -c "Set :CFBundleVersion $VER" "$C/Info.plist"
  [ -z "$SRC" ] || /usr/libexec/PlistBuddy -c "Add :AetherSource string $SRC" "$C/Info.plist"
  cp -R web "$C/Resources/web"; cp menubar.png "$C/Resources/menubar.png"
  if [ ! -f build/AppIcon.icns ] || [ icon.png -nt build/AppIcon.icns ]; then
    local I=build/AppIcon.iconset; mkdir -p "$I"
    for s in 16 32 128 256 512; do
      sips -z $s $s icon.png --out "$I/icon_${s}x${s}.png" >/dev/null
      sips -z $((s*2)) $((s*2)) icon.png --out "$I/icon_${s}x${s}@2x.png" >/dev/null
    done
    iconutil -c icns "$I" -o build/AppIcon.icns
  fi
  cp build/AppIcon.icns "$C/Resources/AppIcon.icns"
  xattr -cr "$APP"; codesign --force --deep --sign - "$APP"; codesign --verify "$APP"
}
