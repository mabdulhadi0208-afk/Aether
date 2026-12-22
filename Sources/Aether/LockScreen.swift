import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - Lock Screen
/// macOS has no public way to draw on the Lock Screen. This asks the window server for a layer
/// above it (looked up at run time, so a macOS without these calls simply keeps the still frame).
/// The windows never take clicks or keys, and stay see-through where the clock and password are.
final class LockLayer {
    private typealias Conn = @convention(c) () -> Int32
    private typealias Create = @convention(c) (Int32, Int32, CFDictionary?) -> Int32
    private typealias Level = @convention(c) (Int32, Int32, Int32) -> Int32
    private typealias Show = @convention(c) (Int32, CFArray) -> Int32
    private typealias AddTo = @convention(c) (Int32, Int32, CFArray, Int32) -> Int32
    private let conn: Int32, space: Int32, showSpaces: Show, add: AddTo

    init?() {
        guard let h = dlopen("/System/Library/PrivateFrameworks/SkyLight.framework/SkyLight", RTLD_NOW),
              let a = dlsym(h, "SLSMainConnectionID"), let b = dlsym(h, "SLSSpaceCreate"), let c = dlsym(h, "SLSSpaceSetAbsoluteLevel"),
              let d = dlsym(h, "SLSShowSpaces"), let e = dlsym(h, "SLSSpaceAddWindowsAndRemoveFromSpaces") else { return nil }
        conn = unsafeBitCast(a, to: Conn.self)()
        space = unsafeBitCast(b, to: Create.self)(conn, 1, nil)
        guard space != 0 else { return nil }
        _ = unsafeBitCast(c, to: Level.self)(conn, space, 400)
        showSpaces = unsafeBitCast(d, to: Show.self)
        add = unsafeBitCast(e, to: AddTo.self)
        _ = showSpaces(conn, [space] as CFArray)
    }
    func put(_ w: NSWindow) {
        w.orderFrontRegardless()
        _ = add(conn, space, [w.windowNumber] as CFArray, 7)
        _ = showSpaces(conn, [space] as CFArray)
    }
    /// Soft holes for the menu bar and clock at the top, and the account and password at the bottom.
    static func mask(size: CGSize) -> CALayer {
        let w = 640, h = max(1, Int(640 * size.height / size.width))
        let l = CALayer(); l.frame = CGRect(origin: .zero, size: size)
        guard let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return l }
        let W = CGFloat(w), H = CGFloat(h)
        c.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
        c.setBlendMode(.destinationOut)
        let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [CGColor(red: 0, green: 0, blue: 0, alpha: 1), CGColor(red: 0, green: 0, blue: 0, alpha: 1), CGColor(red: 0, green: 0, blue: 0, alpha: 0)] as CFArray, locations: [0, 0.6, 1])!
        func hole(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat) {
            c.saveGState(); c.translateBy(x: x * W, y: y * H); c.scaleBy(x: rx * W, y: ry * H)
            c.drawRadialGradient(g, startCenter: .zero, startRadius: 0, endCenter: .zero, endRadius: 1, options: []); c.restoreGState()
        }
        hole(0.5, 0.82, 0.30, 0.24)
        hole(0.5, 0.10, 0.22, 0.27)
        hole(0.96, 1.0, 0.20, 0.09)
        l.contents = c.makeImage(); l.contentsGravity = .resize
        return l
    }
}
