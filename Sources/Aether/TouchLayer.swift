import Cocoa

// MARK: - Touchscreen
/// macOS only hands finger touches to a gesture recognizer in the window under the finger. The wallpaper
/// sits below the desktop icons, so this clear layer sits just above them and passes touches down.
/// It steps aside whenever the mouse or trackpad is in use, so icons keep working as usual.
final class TouchLayer: NSPanel {
    let key: String
    init(screen: NSScreen, key: String, onTouch: @escaping (TouchLayer, TouchPhase) -> Void) {
        self.key = key
        super.init(contentRect: screen.frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        setFrame(screen.frame, display: true)
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopIconWindow)) + 1)
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        isOpaque = false
        // Fully clear pixels can be skipped when macOS looks for the window under a finger.
        backgroundColor = NSColor(white: 0, alpha: 0.005)
        hasShadow = false
        hidesOnDeactivate = false
        canHide = false
        animationBehavior = .none
        isReleasedWhenClosed = false
        ignoresMouseEvents = false
        let v = TouchView(frame: NSRect(origin: .zero, size: screen.frame.size))
        v.autoresizingMask = [.width, .height]
        v.send = { [weak self] p in if let s = self { onTouch(s, p) } }
        contentView = v
        orderFrontRegardless()
    }
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

enum TouchPhase {
    case move(CGPoint, down: Bool)   // the first finger, 0...1 with y up
    case tap(CGPoint)                // every other finger
    case end
    case hold                        // pressed without moving: let the icons have the next touches
    case click(CGPoint)              // a mouse or trackpad click, or a tap macOS turned into one
}

final class TouchView: NSView {
    var send: (TouchPhase) -> Void = { _ in }
    private var lastTouch = Date.distantPast, pan: CGPoint?
    override init(frame: NSRect) {
        super.init(frame: frame)
        let r = FingerRecognizer(target: nil, action: nil)
        r.allowedTouchTypes = .direct
        r.send = { [weak self] p in self?.lastTouch = Date(); self?.send(p) }
        addGestureRecognizer(r)
    }
    required init?(coder: NSCoder) { fatalError("not supported") }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    private var viaTouch: Bool { Date().timeIntervalSince(lastTouch) < 0.6 }
    private func unit(_ e: NSEvent) -> CGPoint {
        let p = convert(e.locationInWindow, from: nil)
        return CGPoint(x: p.x / max(1, bounds.width), y: p.y / max(1, bounds.height))
    }
    // If macOS translates a touch into mouse or scroll events instead, use those.
    override func mouseDown(with e: NSEvent) { if !viaTouch { send(.click(unit(e))) } }
    override func mouseDragged(with e: NSEvent) { if !viaTouch { send(.move(unit(e), down: true)) } }
    override func mouseUp(with e: NSEvent) { if !viaTouch { send(.end) } }
    override func rightMouseDown(with e: NSEvent) { if !viaTouch { send(.hold) } }
    override func scrollWheel(with e: NSEvent) {
        guard !viaTouch else { return }
        if e.phase.contains(.began) || pan == nil { pan = unit(e) }
        pan!.x += e.scrollingDeltaX / max(1, bounds.width)
        pan!.y -= e.scrollingDeltaY / max(1, bounds.height)
        send(.move(pan!, down: true))
        if e.phase.contains(.ended) || e.phase.contains(.cancelled) { pan = nil; send(.end) }
    }
}

/// Follows raw fingers. The first one steers the wallpaper and the others make splashes.
final class FingerRecognizer: NSGestureRecognizer {
    var send: (TouchPhase) -> Void = { _ in }
    private var first: (NSCopying & NSObjectProtocol)?
    private var start = CGPoint.zero, last = CGPoint.zero, moved = false, holdTimer: Timer?

    private func point(_ t: NSTouch) -> CGPoint { view.map { t.location(in: $0) } ?? .zero }
    private func unit(_ p: CGPoint) -> CGPoint {
        guard let b = view?.bounds, b.width > 0, b.height > 0 else { return .zero }
        return CGPoint(x: p.x / b.width, y: p.y / b.height)
    }
    override func location(in v: NSView?) -> NSPoint { view?.convert(last, to: v) ?? last }

    override func touchesBegan(with event: NSEvent) {
        for t in event.touches(matching: .began, in: view) where t.type == .direct {
            let p = point(t)
            if first == nil {
                first = t.identity; start = p; last = p; moved = false
                send(.move(unit(p), down: false)); send(.move(unit(p), down: true))
                holdTimer = Timer.scheduledTimer(withTimeInterval: 0.9, repeats: false) { [weak self] _ in
                    guard let s = self, s.first != nil, !s.moved else { return }
                    s.send(.hold)
                }
                state = .began
            } else { send(.tap(unit(p))) }
        }
    }
    override func touchesMoved(with event: NSEvent) {
        guard let id = first, let t = event.touches(matching: .touching, in: view).first(where: { $0.identity.isEqual(id) }) else { return }
        last = point(t)
        if hypot(last.x - start.x, last.y - start.y) > 8 { moved = true }
        send(.move(unit(last), down: true))
        state = .changed
    }
    override func touchesEnded(with event: NSEvent) { lift(event, .ended) }
    override func touchesCancelled(with event: NSEvent) { lift(event, .cancelled) }
    private func lift(_ event: NSEvent, _ s: NSGestureRecognizer.State) {
        // The whole gesture is over once the last finger is up.
        let left = event.touches(matching: .touching, in: view)
        if let id = first, !left.contains(where: { $0.identity.isEqual(id) }) { first = left.first?.identity; send(.end) }
        if left.isEmpty { finish(); state = s }
    }
    private func finish() { holdTimer?.invalidate(); holdTimer = nil; if first != nil { send(.end) }; first = nil }
    override func reset() { super.reset(); finish() }
}
