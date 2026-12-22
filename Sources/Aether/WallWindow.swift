import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - One borderless window per display, behind the desktop icons.
/// A still of the last good frame always sits behind the live page, so a page that is loading,
/// restarting or waiting for the graphics chip shows the wallpaper instead of a gray screen.
final class WallWindow: NSWindow {
    let web: WKWebView
    var display: NSScreen
    let key: String
    let forLock: Bool
    var hasPointer = false
    var occluded = false
    var loaded = false
    var lastTime = -1.0, stuck = 0, lastReload = Date()
    let root = NSView()

    init(screen: NSScreen, config: WKWebViewConfiguration, forLock: Bool = false) {
        display = screen
        self.forLock = forLock
        key = App.key(for: screen)
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        setFrame(screen.frame, display: true)
        // One step under the desktop icons, so it is always above the system wallpaper.
        level = forLock ? .screenSaver : NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopIconWindow)) - 1)
        canHide = false
        animationBehavior = .none
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        ignoresMouseEvents = true
        isOpaque = !forLock
        hasShadow = false
        backgroundColor = forLock ? .clear : .black
        isReleasedWhenClosed = false
        web.setValue(false, forKey: "drawsBackground")
        // Keep drawing while covered, so nothing has to wake up when the desktop comes back.
        if web.responds(to: NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")) { web.setValue(false, forKey: "windowOcclusionDetectionEnabled") }
        root.frame = NSRect(origin: .zero, size: screen.frame.size)
        root.wantsLayer = true
        root.layer?.backgroundColor = forLock ? nil : NSColor.black.cgColor
        root.layer?.contentsGravity = .resizeAspectFill
        web.autoresizingMask = [.width, .height]
        root.addSubview(web)
        contentView = root
        if !forLock { orderFrontRegardless() }
    }
    required init?(coder: NSCoder) { fatalError("not supported") }
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func setStill(_ img: NSImage?) {
        guard let cg = img?.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return }
        CATransaction.begin(); CATransaction.setDisableActions(true)
        root.layer?.contents = cg
        CATransaction.commit()
    }
    func move(to s: NSScreen) {
        display = s
        if frame != s.frame { setFrame(s.frame, display: true) }
    }
}
