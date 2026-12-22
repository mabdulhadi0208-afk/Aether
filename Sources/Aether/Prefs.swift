import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - JSON helpers
func jsonString(_ o: Any) -> String {
    guard JSONSerialization.isValidJSONObject(o), let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return "null" }
    return s
}
func jsonObject(_ s: String?) -> Any? {
    guard let s = s, let d = s.data(using: .utf8) else { return nil }
    return try? JSONSerialization.jsonObject(with: d)
}

// MARK: - Preferences
enum Prefs {
    static let d = UserDefaults.standard
    static func bool(_ k: String, _ def: Bool) -> Bool { d.object(forKey: k) as? Bool ?? def }
    static var preset: [String: Any] {
        get { jsonObject(d.string(forKey: "preset")) as? [String: Any] ?? ["id": "b-xdr-ribbons", "name": "XDR Ribbons", "world": "xdr", "params": [String: Any]()] }
        set { d.set(jsonString(newValue), forKey: "preset") }
    }
    static var perDisplay: [String: [String: Any]] {
        get { jsonObject(d.string(forKey: "perDisplay")) as? [String: [String: Any]] ?? [:] }
        set { d.set(jsonString(newValue), forKey: "perDisplay") }
    }
    static var mode: String { get { d.string(forKey: "displayMode") ?? "mirror" } set { d.set(newValue, forKey: "displayMode") } }
    static var medias: [[String: String]] {
        get { jsonObject(d.string(forKey: "medias")) as? [[String: String]] ?? [] }
        set { d.set(jsonString(newValue), forKey: "medias") }
    }
    static var mine: [[String: Any]] {
        get { jsonObject(d.string(forKey: "mine")) as? [[String: Any]] ?? [] }
        set { d.set(jsonString(newValue), forKey: "mine") }
    }
    static var playlists: [[String: Any]] {
        get { jsonObject(d.string(forKey: "playlists")) as? [[String: Any]] ?? [] }
        set { d.set(jsonString(newValue), forKey: "playlists") }
    }
    static var settings: [String: Any] {
        get {
            var s: [String: Any] = ["fps": 60, "quality": 1.25, "pauseFull": true, "pauseBat": false, "lowPower": false, "alwaysOn": true, "lock": true, "react": true, "match": true, "login": true]
            if let o = jsonObject(d.string(forKey: "settings")) as? [String: Any] { s.merge(o) { _, n in n } }
            return s
        }
        set { d.set(jsonString(newValue), forKey: "settings") }
    }
    static func setting(_ k: String) -> Bool { settings[k] as? Bool ?? true }
    static func num(_ k: String, _ def: Double) -> Double { (settings[k] as? NSNumber)?.doubleValue ?? def }
}
