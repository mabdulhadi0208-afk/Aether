import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - Updates
/// Rebuilds from the source folder on this Mac. When VERSION there differs from the running
/// app, update.sh recompiles what changed, signs the app and swaps it into /Applications.
final class SourceUpdater {
    let source: URL?
    private(set) var busy = false
    var onChange: () -> Void = {}
    init() {
        let p = Bundle.main.object(forInfoDictionaryKey: "AetherSource") as? String ?? ""
        let u = URL(fileURLWithPath: p)
        source = !p.isEmpty && FileManager.default.fileExists(atPath: u.appendingPathComponent("update.sh").path) ? u : nil
    }
    var current: String { (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String) ?? "1.0" }
    var available: String? {
        guard let s = source, let v = try? String(contentsOf: s.appendingPathComponent("VERSION"), encoding: .utf8) else { return nil }
        let t = v.trimmingCharacters(in: .whitespacesAndNewlines)
        return t.isEmpty || t == current ? nil : t
    }
    func check() {
        guard !busy, let v = available, Prefs.d.string(forKey: "failedUpdate") != v else { return }
        run()
    }
    func run() {
        guard !busy, let s = source else { return }
        busy = true; onChange()
        let v = available ?? current
        log("updating to \(v)")
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("aether-update.txt")
        FileManager.default.createFile(atPath: out.path, contents: nil)
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/bin/bash")
        p.arguments = [s.appendingPathComponent("update.sh").path]
        if let h = try? FileHandle(forWritingTo: out) { p.standardOutput = h; p.standardError = h }
        // On success the script replaces and reopens the app, so only a failure gets here.
        p.terminationHandler = { t in
            DispatchQueue.main.async {
                self.busy = false
                if t.terminationStatus != 0 {
                    Prefs.d.set(v, forKey: "failedUpdate")
                    log("update failed, keeping \(self.current): \((try? String(contentsOf: out, encoding: .utf8))?.suffix(1500) ?? "")")
                }
                self.onChange()
            }
        }
        do { try p.run() } catch { busy = false; log("update could not start: \(error)"); onChange() }
    }
}
