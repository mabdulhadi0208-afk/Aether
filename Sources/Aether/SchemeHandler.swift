import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

// MARK: - Serves bundled web files and the user's media on aether://
final class SchemeHandler: NSObject, WKURLSchemeHandler {
    let root: URL
    let resolveMedia: (String) -> URL?
    init(root: URL, resolveMedia: @escaping (String) -> URL?) { self.root = root.standardizedFileURL; self.resolveMedia = resolveMedia }

    func mime(_ ext: String) -> String {
        ["html": "text/html", "js": "text/javascript", "css": "text/css", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg",
         "jpeg": "image/jpeg", "heic": "image/heic", "gif": "image/gif", "svg": "image/svg+xml", "mp4": "video/mp4", "m4v": "video/mp4",
         "mov": "video/quicktime", "webm": "video/webm"][ext.lowercased()] ?? "application/octet-stream"
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let fail = { task.didFailWithError(NSError(domain: "aether", code: 404)) }
        if url.host == "media" {
            guard let file = resolveMedia(url.lastPathComponent),
                  let attrs = try? FileManager.default.attributesOfItem(atPath: file.path),
                  let size = (attrs[.size] as? NSNumber)?.int64Value, let fh = try? FileHandle(forReadingFrom: file) else { fail(); return }
            defer { try? fh.close() }
            var start: Int64 = 0, end: Int64 = size - 1, partial = false
            if let r = task.request.value(forHTTPHeaderField: "Range"), r.hasPrefix("bytes=") {
                let parts = r.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
                if let s = Int64(parts.first ?? "") { start = s }
                if parts.count > 1, let e = Int64(parts[1]) { end = e }
                partial = true
            }
            // Videos ask for ranges and get them in pieces. A picture is asked for once and needs all of it.
            end = min(end, size - 1, partial ? start + 8 * 1024 * 1024 - 1 : size - 1)
            guard start <= end else { fail(); return }
            try? fh.seek(toOffset: UInt64(start))
            let data = fh.readData(ofLength: Int(end - start + 1))
            var h = ["Content-Type": mime(file.pathExtension), "Content-Length": "\(data.count)", "Accept-Ranges": "bytes", "Access-Control-Allow-Origin": "*"]
            if partial || data.count < size { h["Content-Range"] = "bytes \(start)-\(start + Int64(data.count) - 1)/\(size)" }
            if let resp = HTTPURLResponse(url: url, statusCode: (partial || data.count < size) ? 206 : 200, httpVersion: "HTTP/1.1", headerFields: h) {
                task.didReceive(resp); task.didReceive(data); task.didFinish()
            }
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/studio.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path), let data = try? Data(contentsOf: file) else { fail(); return }
        let h = ["Content-Type": mime(file.pathExtension), "Content-Length": "\(data.count)", "Access-Control-Allow-Origin": "*"]
        if let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: h) {
            task.didReceive(resp); task.didReceive(data); task.didFinish()
        }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
