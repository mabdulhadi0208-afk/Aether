import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - One borderless window per display, behind the desktop icons.
final class WallWindow: NSWindow {
    let web: WKWebView
    let display: NSScreen
    let key: String
    var hasPointer = false
    var occluded = false
    var loaded = false

    init(screen: NSScreen, config: WKWebViewConfiguration) {
        display = screen
        key = App.key(for: screen)
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        setFrame(screen.frame, display: true)
        // One step under the desktop icons, so it is always above the system wallpaper.
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(env["AETHER_OLD_LEVEL"] == nil ? .desktopIconWindow : .desktopWindow)) - (env["AETHER_OLD_LEVEL"] == nil ? 1 : 0))
        canHide = false
        animationBehavior = .none
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        ignoresMouseEvents = true
        isOpaque = true
        hasShadow = false
        backgroundColor = .black
        isReleasedWhenClosed = false
        let root = NSView(frame: NSRect(origin: .zero, size: screen.frame.size))
        root.wantsLayer = true
        root.layer?.backgroundColor = NSColor.black.cgColor
        web.autoresizingMask = [.width, .height]
        root.addSubview(web)
        contentView = root
        orderFrontRegardless()
    }
    required init?(coder: NSCoder) { fatalError("not supported") }
}
