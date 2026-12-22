import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - Log (~/Library/Application Support/Aether/log.txt)
let env = ProcessInfo.processInfo.environment
func log(_ s: String) {
    let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Aether")
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    let f = dir.appendingPathComponent("log.txt")
    let line = "\(ISO8601DateFormatter().string(from: Date())) \(s)\n"
    if let size = (try? FileManager.default.attributesOfItem(atPath: f.path))?[.size] as? NSNumber, size.intValue > 200_000 { try? FileManager.default.removeItem(at: f) }
    if let h = try? FileHandle(forWritingTo: f) { h.seekToEndOfFile(); h.write(line.data(using: .utf8)!); try? h.close() }
    else { try? line.write(to: f, atomically: true, encoding: .utf8) }
}
