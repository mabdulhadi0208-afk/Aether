# Layout of the Aether installer window (used by dmgbuild).
import os
app = os.path.abspath("build/Aether.app")
format = "UDZO"
files = [app]
symlinks = {"Applications": "/Applications"}
icon = os.path.abspath("build/Aether.app/Contents/Resources/AppIcon.icns")
background = os.path.abspath("dmg/background.png")
window_rect = ((240, 200), (720, 508))
default_view = "icon-view"
show_icon_preview = False
show_status_bar = show_tab_view = show_toolbar = show_pathbar = show_sidebar = False
icon_size = 128
text_size = 13
icon_locations = {"Aether.app": (190, 228), "Applications": (530, 228)}
