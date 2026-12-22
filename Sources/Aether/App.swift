import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

let kWalls: [(group: String, id: String, name: String)] = [
    ("True Black", "xdr", "XDR Ribbons"), ("True Black", "dots", "Dot Wave"), ("True Black", "hex", "Hive"), ("True Black", "code", "Signal"),
    ("Touch", "fluid", "Ink"), ("Touch", "ripple", "Lake"), ("Touch", "fog", "Fog Glass"), ("Touch", "particles", "Swarm"), ("Touch", "chrome", "Liquid Metal"), ("Touch", "lava", "Lava Lamp"),
    ("Outside", "ocean", "Golden Hour"), ("Outside", "dunes", "Dunes"), ("Outside", "clouds", "Cloudline"), ("Outside", "storm", "Thunderhead"), ("Outside", "snow", "First Snow"), ("Outside", "petals", "Blossom"), ("Outside", "fireflies", "Fireflies"), ("Outside", "reef", "Shallows"), ("Outside", "aurora", "Aurora"),
    ("Space", "hole", "Event Horizon"), ("Space", "galaxy", "Spiral"), ("Space", "planet", "Ringworld"), ("Space", "warp", "Warp"),
    ("Design", "mesh", "Bloom"), ("Design", "reeded", "Fluted Glass"), ("Design", "paper", "Paper Hills"), ("Design", "topo", "Contour"), ("Design", "kaleido", "Kaleidoscope"), ("Design", "synth", "Night Drive"), ("Design", "skyline", "Skyline")
]

// MARK: - App
final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, NSWindowDelegate {
    var walls: [WallWindow] = []
    var retiring: [WallWindow] = []
    var lockWalls: [WallWindow] = []
    lazy var lockLayer = LockLayer()
    var isLocked = false
    var touchLayers: [TouchLayer] = []
    var fingerDown = false, lastFinger = Date.distantPast, asideUntil = Date.distantPast, sawFinger = false
    var stills: [String: NSImage] = [:], stillURL: [String: URL] = [:]
    var screenWork: DispatchWorkItem?
    var awake: NSObjectProtocol?
    var status: NSStatusItem!
    var wallConfig: WKWebViewConfiguration!
    var studio: NSWindow?
    var studioWeb: WKWebView?
    var userPaused = false, sleeping = false, onBattery = false, lowPower = false, isPaused = false
    var lastMouse = NSPoint(x: -9999, y: -9999), lastDown = false, overDesktop = true, tickCount = 0
    var snapWork: DispatchWorkItem?
    var playTimer: Timer?
    var playIndex = -1
    let updater = SourceUpdater()
    var version: String { (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String) ?? "1.0" }

    var webRoot: URL { Bundle.main.resourceURL!.appendingPathComponent("web") }
    var supportDir: URL {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Aether")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }

    static func key(for s: NSScreen) -> String {
        if let n = s.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber { return "d\(n.uint32Value)" }
        return s.localizedName
    }

    func applicationDidFinishLaunching(_ n: Notification) {
        NSApp.setActivationPolicy(.accessory)
        updater.onChange = { [weak self] in self?.refreshMenu() }
        let u = Timer(timeInterval: 10, repeats: true) { [weak self] _ in if Prefs.setting("autoUpdate") { self?.updater.check() } }
        RunLoop.main.add(u, forMode: .common)
        if !Prefs.bool("power2", false) {
            // Earlier versions paused on battery by default, which left the desktop frozen.
            Prefs.d.set(true, forKey: "power2")
            var s = Prefs.settings; s["pauseBat"] = false; s["lowPower"] = false; Prefs.settings = s
        }
        log("start \(version) macOS \(ProcessInfo.processInfo.operatingSystemVersionString)")
        wallConfig = makeConfig(studio: false)
        addPersonal()
        buildStatus()
        buildWalls()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(powerStateChanged), name: .NSProcessInfoPowerStateDidChange, object: nil)
        let ws = NSWorkspace.shared.notificationCenter
        ws.addObserver(self, selector: #selector(goSleep), name: NSWorkspace.screensDidSleepNotification, object: nil)
        ws.addObserver(self, selector: #selector(wake), name: NSWorkspace.screensDidWakeNotification, object: nil)
        ws.addObserver(self, selector: #selector(goSleep), name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
        ws.addObserver(self, selector: #selector(wake), name: NSWorkspace.sessionDidBecomeActiveNotification, object: nil)
        ws.addObserver(self, selector: #selector(spaceChanged), name: NSWorkspace.activeSpaceDidChangeNotification, object: nil)
        let dn = DistributedNotificationCenter.default()
        dn.addObserver(self, selector: #selector(locked), name: NSNotification.Name("com.apple.screenIsLocked"), object: nil, suspensionBehavior: .deliverImmediately)
        dn.addObserver(self, selector: #selector(unlocked), name: NSNotification.Name("com.apple.screenIsUnlocked"), object: nil, suspensionBehavior: .deliverImmediately)
        // Stops macOS from putting a "background" app to sleep and freezing the wallpaper.
        awake = ProcessInfo.processInfo.beginActivity(options: .userInitiatedAllowingIdleSystemSleep, reason: "Live wallpaper")
        let st = Timer(timeInterval: 5, target: self, selector: #selector(writeStatus), userInfo: nil, repeats: true)
        RunLoop.main.add(st, forMode: .common)
        let dog = Timer(timeInterval: 4, target: self, selector: #selector(watchdog), userInfo: nil, repeats: true)
        RunLoop.main.add(dog, forMode: .common)
        let t = Timer(timeInterval: 1.0 / 60.0, target: self, selector: #selector(tick), userInfo: nil, repeats: true)
        RunLoop.main.add(t, forMode: .common)
        let p = Timer(timeInterval: 5, target: self, selector: #selector(powerCheck), userInfo: nil, repeats: true)
        RunLoop.main.add(p, forMode: .common)
        powerCheck()
        powerStateChanged()
        schedulePlaylist()
        if UserDefaults.standard.object(forKey: "firstRun") == nil {
            UserDefaults.standard.set(false, forKey: "firstRun")
            if Prefs.setting("login") { try? SMAppService.mainApp.register() }
            openStudio()
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool { openStudio(); return true }

    func makeConfig(studio: Bool) -> WKWebViewConfiguration {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(SchemeHandler(root: webRoot) { id in
            guard let m = Prefs.medias.first(where: { $0["id"] == id }), let p = m["path"] else { return nil }
            return URL(fileURLWithPath: p)
        }, forURLScheme: "aether")
        c.mediaTypesRequiringUserActionForPlayback = []
        if studio { c.userContentController.add(self, name: "aether") }
        return c
    }

    func wallURL() -> URL {
        let q = Prefs.num("quality", 1.25)
        return URL(string: String(format: "aether://app/wall.html?w=fluid&dpr=%.2f&preserve=1&still=1", q))!
    }

    // MARK: Presets
    /// Resolves a preset coming from the Studio into one the wallpaper page can play.
    func resolved(_ p: [String: Any]) -> [String: Any] {
        var out = p
        if var m = p["media"] as? [String: Any], let mid = m["mid"] as? String {
            m["src"] = "aether://media/\(mid)"
            out["media"] = m
        }
        return out
    }
    func preset(for w: WallWindow) -> [String: Any] {
        if Prefs.mode == "each", let p = Prefs.perDisplay[w.key] { return p }
        return Prefs.preset
    }
    func push(_ w: WallWindow) {
        guard w.loaded else { return }
        let fps = Prefs.num("fps", 60)
        js(w.web, "__apply(\(jsonString(resolved(preset(for: w)))));__fps(\(fps));__pause(\(shouldPause(w)))")
    }
    func applyAll() { walls.forEach { push($0) }; refreshMenu(); scheduleSnapshot() }

    // MARK: Walls
    func shouldPause(_ w: WallWindow) -> Bool {
        isPaused || (!w.forLock && !Prefs.setting("alwaysOn") && Prefs.setting("pauseFull") && w.occluded)
    }
    /// Matches windows to the connected displays. Windows that still fit are kept as they are.
    func buildWalls(fresh: Bool = false) {
        var next: [WallWindow] = []
        for s in NSScreen.screens {
            if !fresh, let w = walls.first(where: { $0.key == App.key(for: s) }) { w.move(to: s); next.append(w); continue }
            let w = WallWindow(screen: s, config: wallConfig)
            w.setStill(stills[w.key])
            w.web.navigationDelegate = self
            w.delegate = self
            w.web.load(URLRequest(url: wallURL()))
            next.append(w)
        }
        let gone = walls.filter { w in !next.contains { $0 === w } }
        walls = next
        retiring += gone
        // The old picture stays up until its replacement has had time to draw.
        DispatchQueue.main.asyncAfter(deadline: .now() + (fresh ? 2.5 : 0)) { [weak self] in
            gone.forEach { $0.orderOut(nil); $0.close() }
            self?.retiring.removeAll { w in gone.contains { $0 === w } }
        }
        if fresh { gone.forEach { $0.orderFrontRegardless() } }
        sendDisplays()
        buildTouch()
    }

    // MARK: Touchscreen
    func hasTouch(_ s: NSScreen) -> Bool {
        if env["AETHER_FORCE_TOUCH"] != nil || Prefs.settings["touch"] as? String == "on" { return true }
        guard s.responds(to: NSSelectorFromString("touchCapabilities")), let n = s.value(forKey: "touchCapabilities") as? NSNumber else { return false }
        return n.intValue != 0
    }
    var touchOn: Bool { !touchLayers.isEmpty }
    func buildTouch() {
        let off = Prefs.settings["touch"] as? String == "off" || !Prefs.setting("react")
        let want = off ? [] : NSScreen.screens.filter(hasTouch)
        let same = want.count == touchLayers.count && want.allSatisfy { s in touchLayers.contains { $0.key == App.key(for: s) && $0.frame == s.frame } }
        if same { return }
        touchLayers.forEach { $0.orderOut(nil); $0.close() }
        touchLayers = want.map { s in TouchLayer(screen: s, key: App.key(for: s)) { [weak self] l, p in self?.finger(l, p) } }
        log("touchscreen layers: \(touchLayers.count) of \(NSScreen.screens.count) displays")
        refreshMenu()
    }
    func finger(_ l: TouchLayer, _ p: TouchPhase) {
        guard !isPaused, let w = walls.first(where: { $0.key == l.key }) else { return }
        if !sawFinger { sawFinger = true; log("first touch received: \(p)") }
        let now = Date()
        switch p {
        case .move(let u, let down):
            fingerDown = true; lastFinger = now
            js(w.web, String(format: "__ptr(%.4f,%.4f,%d)", u.x, u.y, down ? 1 : 0))
        case .tap(let u):
            lastFinger = now
            js(w.web, String(format: "__tap(%.4f,%.4f)", u.x, u.y))
        case .end:
            fingerDown = false; lastFinger = now
            js(w.web, "__ptr(-1,-1,0)")
        case .hold:
            asideUntil = now.addingTimeInterval(5)
        case .click(let u):
            js(w.web, String(format: "__tap(%.4f,%.4f)", u.x, u.y))
            // A click right where the cursor rests came from the mouse, so give the icons the next one.
            let m = NSEvent.mouseLocation, f = l.frame
            if hypot(m.x - lastMouse.x, m.y - lastMouse.y) < 2, hypot(f.minX + u.x * f.width - m.x, f.minY + u.y * f.height - m.y) < 3 { asideUntil = now.addingTimeInterval(4) }
            else { lastFinger = now }
        }
    }
    /// Lets the mouse and trackpad through to the desktop icons while they are being used.
    func stepAside(mouseMoved: Bool) {
        guard touchOn else { return }
        let now = Date()
        if mouseMoved && !fingerDown && now.timeIntervalSince(lastFinger) > 0.4 { asideUntil = max(asideUntil, now.addingTimeInterval(2)) }
        let aside = isLocked || (!fingerDown && now < asideUntil)
        for l in touchLayers where l.ignoresMouseEvents != aside { l.ignoresMouseEvents = aside }
    }
    @objc func toggleTouch() {
        var s = Prefs.settings; s["touch"] = touchOn ? "off" : "on"; Prefs.settings = s
        buildTouch(); refreshMenu()
    }
    @objc func screensChanged() {
        screenWork?.cancel()
        let wk = DispatchWorkItem { [weak self] in self?.buildWalls() }
        screenWork = wk
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4, execute: wk)
    }

    /// What is running right now, kept next to the source for troubleshooting. Never leaves this Mac by itself.
    @objc func writeStatus() {
        guard let dir = updater.source?.appendingPathComponent("build"), let w = walls.first else { return }
        let p = preset(for: w)
        w.web.evaluateJavaScript("JSON.stringify(window.__info?__info():{})") { [weak self] r, e in
            guard let self = self else { return }
            let s: [String: Any] = ["time": "\(Date())", "version": self.version, "app": Bundle.main.bundlePath, "macOS": ProcessInfo.processInfo.operatingSystemVersionString,
                "wallpaper": p["name"] as? String ?? "", "scene": p["world"] as? String ?? "", "paused": self.isPaused, "covered": w.occluded, "page": r as? String ?? "\(String(describing: e))",
                "displays": NSScreen.screens.count, "touchCapable": NSScreen.screens.map { self.hasTouch($0) }, "touchLayers": self.touchLayers.count, "fingerSeen": self.sawFinger, "failedUpdate": Prefs.d.string(forKey: "failedUpdate") ?? ""]
            try? jsonString(s).write(to: dir.appendingPathComponent("status.json"), atomically: true, encoding: .utf8)
        }
    }

    /// Restarts a page that stopped drawing. The still frame covers for it meanwhile.
    @objc func watchdog() {
        for w in walls + lockWalls where w.loaded && !shouldPause(w) && !sleeping {
            w.web.evaluateJavaScript("window.__info?(__info().time??-1):-1") { [weak self, weak w] r, _ in
                guard let self = self, let w = w, let t = (r as? NSNumber)?.doubleValue, t >= 0 else { return }
                w.stuck = t == w.lastTime ? w.stuck + 1 : 0
                w.lastTime = t
                if w.stuck >= 2 && !w.occluded && Date().timeIntervalSince(w.lastReload) > 30 {
                    log("wall \(w.key) stopped drawing, restarting it")
                    w.stuck = 0; w.lastReload = Date(); w.loaded = false
                    w.web.load(URLRequest(url: self.wallURL()))
                }
            }
        }
    }

    // MARK: Lock Screen
    @objc func locked() {
        isLocked = true
        guard Prefs.setting("lock"), !userPaused, lockWalls.isEmpty else { return }
        guard let layer = lockLayer else { log("lock screen layer is not available on this macOS"); return }
        lockWalls = NSScreen.screens.map { s in
            let w = WallWindow(screen: s, config: wallConfig, forLock: true)
            w.web.navigationDelegate = self
            w.alphaValue = 0
            w.root.layer?.mask = LockLayer.mask(size: s.frame.size)
            w.web.load(URLRequest(url: wallURL()))
            layer.put(w)
            return w
        }
        log("lock screen: \(lockWalls.count) animated")
    }
    @objc func unlocked() {
        isLocked = false
        let old = lockWalls; lockWalls = []
        old.forEach { $0.orderOut(nil); $0.close() }
        walls.forEach { $0.orderFrontRegardless() }
        updatePause()
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let w = (walls + lockWalls).first(where: { $0.web === webView }) else { return }
        w.loaded = true
        push(w)
        if w.forLock {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak w] in
                NSAnimationContext.runAnimationGroup { $0.duration = 0.8; w?.animator().alphaValue = 1 }
            }
            return
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak w] in
            guard let w = w else { return }
            w.web.evaluateJavaScript("JSON.stringify(window.__info?__info():{})") { r, e in
                log("wall \(w.key) level=\(w.level.rawValue) visible=\(w.occlusionState.contains(.visible)) paused=\(self.isPaused) page=\(r ?? "none") err=\(e.map { "\($0)" } ?? "none")")
            }
        }
        scheduleSnapshot()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { log("load failed: \(error)") }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { log("load failed: \(error)") }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        log("web process ended, reloading")
        (walls + lockWalls).first { $0.web === webView }?.loaded = false
        webView.load(URLRequest(url: wallURL()))
    }

    func js(_ w: WKWebView?, _ s: String) { w?.evaluateJavaScript("try{\(s)}catch(e){}", completionHandler: nil) }

    func windowDidChangeOcclusionState(_ n: Notification) {
        guard let w = n.object as? WallWindow else { return }
        w.occluded = !w.occlusionState.contains(.visible)
        js(w.web, "__pause(\(shouldPause(w)))")
    }

    // MARK: Pointer
    @objc func tick() {
        guard Prefs.setting("react"), !isPaused else { return }
        let p = NSEvent.mouseLocation
        let down = (NSEvent.pressedMouseButtons & 1) != 0
        tickCount += 1
        stepAside(mouseMoved: p != lastMouse || down)
        if fingerDown { lastMouse = p; lastDown = down; return }
        if !isLocked && tickCount % 6 == 0 { overDesktop = desktopVisible(at: p) }
        if p == lastMouse && down == lastDown { return }
        lastMouse = p; lastDown = down
        for w in isLocked ? lockWalls : walls {
            let f = w.display.frame
            if (overDesktop || isLocked) && f.contains(p) {
                let x = (p.x - f.minX) / f.width, y = (p.y - f.minY) / f.height
                js(w.web, String(format: "__ptr(%.4f,%.4f,%d)", x, y, down ? 1 : 0))
                w.hasPointer = true
            } else if w.hasPointer {
                js(w.web, "__ptr(-1,-1,0)"); w.hasPointer = false
            }
        }
    }

    /// True when no normal app window is under the cursor, so the desktop is what the user sees.
    func desktopVisible(at p: NSPoint) -> Bool {
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return true }
        let h = NSScreen.screens.first?.frame.maxY ?? 0
        let cg = CGPoint(x: p.x, y: h - p.y)
        let me = Int(ProcessInfo.processInfo.processIdentifier)
        for info in list {
            guard (info[kCGWindowLayer as String] as? Int) == 0,
                  (info[kCGWindowOwnerPID as String] as? Int) != me,
                  (info[kCGWindowAlpha as String] as? Double ?? 1) > 0.01,
                  let b = info[kCGWindowBounds as String] as? NSDictionary,
                  let r = CGRect(dictionaryRepresentation: b as CFDictionary) else { continue }
            if r.contains(cg) { return false }
        }
        return true
    }

    // MARK: Power
    @objc func goSleep() { sleeping = true; updatePause() }
    @objc func wake() {
        sleeping = false; walls.forEach { $0.orderFrontRegardless() }; updatePause()
        if let pl = activePlaylist(), (pl["every"] as? NSNumber)?.intValue == 0 { stepPlaylist() }
    }
    @objc func powerCheck() {
        let snap = IOPSCopyPowerSourcesInfo().takeRetainedValue()
        let src = IOPSGetProvidingPowerSourceType(snap).takeUnretainedValue() as String
        let bat = src == "Battery Power" || env["AETHER_FAKE_BATTERY"] != nil
        if bat != onBattery { onBattery = bat; updatePause() }
    }
    @objc func powerStateChanged() {
        DispatchQueue.main.async { self.lowPower = ProcessInfo.processInfo.isLowPowerModeEnabled; self.updatePause() }
    }
    func updatePause() {
        isPaused = userPaused || sleeping || (!Prefs.setting("alwaysOn") && ((Prefs.setting("pauseBat") && onBattery) || (Prefs.setting("lowPower") && lowPower)))
        for w in walls + lockWalls { js(w.web, "__pause(\(shouldPause(w)))") }
        refreshMenu()
    }

    // MARK: Snapshot so Lock Screen, Spaces and Mission Control match.
    func scheduleSnapshot() {
        snapWork?.cancel()
        let wk = DispatchWorkItem { [weak self] in self?.snapshot() }
        snapWork = wk
        DispatchQueue.main.asyncAfter(deadline: .now() + 7, execute: wk)
    }
    func snapshot() {
        let dir = supportDir, stamp = Int(Date().timeIntervalSince1970)
        for (i, w) in walls.enumerated() {
            w.web.takeSnapshot(with: nil) { img, _ in
                guard let img = img, let tiff = img.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff) else { return }
                self.stills[w.key] = img
                w.setStill(img)
                guard Prefs.setting("match"), let png = rep.representation(using: .png, properties: [:]) else { return }
                let url = dir.appendingPathComponent("frame-\(i)-\(stamp).png")
                do {
                    try png.write(to: url)
                    self.stillURL[w.key] = url
                    try NSWorkspace.shared.setDesktopImageURL(url, for: w.display, options: [:])
                    self.cleanStills()
                } catch { log("could not save the still frame: \(error)") }
            }
        }
    }
    /// macOS sets the picture per Space, so other Spaces catch up the first time they are shown.
    @objc func spaceChanged() {
        guard Prefs.setting("match") else { return }
        for w in walls {
            guard let u = stillURL[w.key], NSWorkspace.shared.desktopImageURL(for: w.display) != u else { continue }
            try? NSWorkspace.shared.setDesktopImageURL(u, for: w.display, options: [:])
        }
    }
    /// Another Space can still be showing an older frame. Deleting it turns that desktop gray, so keep plenty.
    func cleanStills() {
        guard let all = try? FileManager.default.contentsOfDirectory(at: supportDir, includingPropertiesForKeys: [.contentModificationDateKey]) else { return }
        let date = { (u: URL) in (try? u.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? .distantPast }
        all.filter { $0.lastPathComponent.hasPrefix("frame-") }.sorted { date($0) > date($1) }.dropFirst(40).forEach { try? FileManager.default.removeItem(at: $0) }
    }

    // MARK: Playlists
    func activePlaylist() -> [String: Any]? { Prefs.playlists.first { ($0["on"] as? Bool) == true } }
    func schedulePlaylist() {
        playTimer?.invalidate(); playTimer = nil
        guard let pl = activePlaylist() else { refreshMenu(); return }
        let tod = pl["tod"] as? Bool ?? false
        let every = (pl["every"] as? NSNumber)?.doubleValue ?? 15
        if tod || every > 0 {
            let interval = tod ? 300 : every * 60
            let t = Timer(timeInterval: interval, target: self, selector: #selector(stepPlaylist), userInfo: nil, repeats: true)
            RunLoop.main.add(t, forMode: .common)
            playTimer = t
        }
        refreshMenu()
    }
    @objc func stepPlaylist() {
        guard let pl = activePlaylist(), let items = pl["presets"] as? [[String: Any]], !items.isEmpty else { return }
        var p: [String: Any]
        if pl["tod"] as? Bool ?? false {
            let h = Calendar.current.component(.hour, from: Date())
            let slot = (5..<12).contains(h) ? 0 : (12..<17).contains(h) ? 1 : (17..<21).contains(h) ? 2 : 3
            p = items[slot % items.count]
        } else if pl["shuffle"] as? Bool ?? false {
            var i = Int.random(in: 0..<items.count)
            if items.count > 1 && i == playIndex { i = (i + 1) % items.count }
            playIndex = i; p = items[i]
        } else {
            playIndex = (playIndex + 1) % items.count; p = items[playIndex]
        }
        Prefs.preset = p
        if Prefs.mode == "each" { Prefs.mode = "mirror" }
        applyAll()
    }

    // MARK: Menu
    func buildStatus() {
        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let b = status.button {
            let mark = Bundle.main.url(forResource: "menubar", withExtension: "png").flatMap { NSImage(contentsOf: $0) }
            mark?.size = NSSize(width: 18, height: 18)
            b.image = mark ?? NSImage(systemSymbolName: "water.waves", accessibilityDescription: "Aether")
            b.setAccessibilityLabel("Aether")
            b.image?.isTemplate = true
        }
        refreshMenu()
    }
    func item(_ t: String, _ a: Selector?, _ k: String = "", on: Bool = false, tag: Int = 0) -> NSMenuItem {
        let i = NSMenuItem(title: t, action: a, keyEquivalent: k)
        i.target = self; i.state = on ? .on : .off; i.tag = tag
        return i
    }
    func refreshMenu() {
        guard status != nil else { return }
        let m = NSMenu()
        let name = Prefs.preset["name"] as? String ?? "Aether"
        let why = userPaused ? " (paused)" : (isPaused && Prefs.setting("pauseBat") && onBattery) ? " (paused on battery)" : (isPaused && Prefs.setting("lowPower") && lowPower) ? " (paused in Low Power Mode)" : ""
        let head = NSMenuItem(title: "Now: \(name)\(why)", action: nil, keyEquivalent: ""); head.isEnabled = false; m.addItem(head)
        m.addItem(item("Open Aether Studio…", #selector(openStudio), ","))
        m.addItem(.separator())
        let cw = Prefs.preset["world"] as? String
        var groups: [String: NSMenu] = [:]
        for (i, w) in kWalls.enumerated() {
            if groups[w.group] == nil {
                let sub = NSMenu(); groups[w.group] = sub
                let head = NSMenuItem(title: w.group, action: nil, keyEquivalent: ""); head.submenu = sub; m.addItem(head)
            }
            let on = cw == w.id && Prefs.preset["media"] == nil
            groups[w.group]!.addItem(item(w.name, #selector(pickWall(_:)), on: on, tag: i))
            if on { m.items.first { $0.submenu === groups[w.group] }?.state = .on }
        }
        m.addItem(.separator())
        if let pl = activePlaylist() {
            m.addItem(item("Next in \(pl["name"] as? String ?? "Playlist")", #selector(stepPlaylist), "n"))
            m.addItem(item("Stop Playlist", #selector(stopPlaylist)))
        }
        m.addItem(item("Import Video or Photo…", #selector(importFromMenu)))
        m.addItem(item("Touch the Wallpaper With Your Finger", #selector(toggleTouch), on: touchOn))
        m.addItem(item(userPaused ? "Resume" : "Pause", #selector(togglePause), "p"))
        m.addItem(.separator())
        if updater.source != nil { m.addItem(updater.busy ? item("Updating…", nil) : item(updater.available.map { "Update to \($0)" } ?? "Rebuild and Update", #selector(checkUpdates))) }
        let v = NSMenuItem(title: "Aether \(version)", action: nil, keyEquivalent: ""); v.isEnabled = false; m.addItem(v)
        m.addItem(item("Quit Aether", #selector(quit), "q"))
        status.menu = m
        js(studioWeb, "window.__now&&__now(\(jsonString(Prefs.preset)),\(jsonString(["why": why])))")
    }
    @objc func pickWall(_ s: NSMenuItem) {
        let w = kWalls[s.tag]
        Prefs.preset = ["id": "w-\(w.id)", "name": w.name, "world": w.id, "params": [String: Any]()]
        Prefs.mode = "mirror"
        applyAll()
    }
    @objc func stopPlaylist() {
        Prefs.playlists = Prefs.playlists.map { var p = $0; p["on"] = false; return p }
        schedulePlaylist()
    }
    @objc func togglePause() { userPaused.toggle(); updatePause() }
    @objc func checkUpdates() { updater.run() }
    @objc func quit() { NSApp.terminate(nil) }
    @objc func importFromMenu() { importMedia(select: false) }

    // MARK: Media library
    /// Pictures and videos dropped in my-wallpapers, next to the source, join the library when Aether starts.
    /// The newest one is put on the desktop once. "ribbons" in the file name picks the Ribbons effect.
    func addPersonal() {
        guard let dir = updater.source?.appendingPathComponent("my-wallpapers"),
              let files = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil, options: .skipsHiddenFiles) else { return }
        var list = Prefs.medias, mine = Prefs.mine
        for u in files.sorted(by: { $0.lastPathComponent < $1.lastPathComponent }) where !list.contains(where: { $0["path"] == u.path }) {
            guard let type = UTType(filenameExtension: u.pathExtension), type.conforms(to: .movie) || type.conforms(to: .image) else { continue }
            let id = "x-" + UUID().uuidString.prefix(8).lowercased(), name = u.deletingPathExtension().lastPathComponent
            let kind = type.conforms(to: .movie) ? "video" : "image"
            let world = kind == "video" ? "media" : name.lowercased().contains("ribbons") ? "strands" : "alive"
            list.append(["id": id, "name": name, "kind": kind, "path": u.path])
            let p: [String: Any] = ["id": "m-" + id, "name": name, "world": world, "params": [String: Any](), "media": ["kind": kind, "mid": id], "mood": "calm", "color": "mono", "colName": "My creations"]
            mine.insert(p, at: 0)
            Prefs.preset = p; Prefs.mode = "mirror"
            log("added your wallpaper: \(name) (\(world))")
        }
        Prefs.medias = list; Prefs.mine = mine
    }
    func importMedia(select: Bool, system: Bool = false) {
        NSApp.activate(ignoringOtherApps: true)
        let p = NSOpenPanel()
        p.allowedContentTypes = [.movie, .video, .mpeg4Movie, .quickTimeMovie, .image]
        p.allowsMultipleSelection = !select
        p.message = system ? "Choose a picture to bring to life" : "Choose videos or photos to use as wallpapers"
        // Opens on the wallpapers that came with this Mac. Any other folder works too.
        if system { p.directoryURL = URL(fileURLWithPath: "/System/Library/Desktop Pictures") }
        guard p.runModal() == .OK else { return }
        var list = Prefs.medias
        for u in p.urls {
            let id = "x-" + UUID().uuidString.prefix(8).lowercased()
            let kind = (UTType(filenameExtension: u.pathExtension)?.conforms(to: .movie) ?? false) ? "video" : "image"
            let item = ["id": id, "name": u.deletingPathExtension().lastPathComponent, "kind": kind, "path": u.path]
            list.append(item)
            let payload: [String: Any] = ["id": id, "name": item["name"]!, "kind": kind, "url": "aether://media/\(id)", "select": select]
            js(studioWeb, "__media(\(jsonString(payload)))")
        }
        Prefs.medias = list
        if studio == nil, let first = list.last, !select {
            Prefs.preset = ["id": first["id"]!, "name": first["name"]!, "world": first["kind"] == "video" ? "media" : "alive", "params": [String: Any](), "media": ["kind": first["kind"]!, "mid": first["id"]!]]
            applyAll()
        }
    }

    // MARK: Studio window
    @objc func openStudio() {
        if studio == nil {
            let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 780),
                             styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
            w.titlebarAppearsTransparent = true
            w.titleVisibility = .hidden
            w.backgroundColor = NSColor(red: 0.03, green: 0.03, blue: 0.04, alpha: 1)
            w.minSize = NSSize(width: 860, height: 600)
            w.isReleasedWhenClosed = false
            w.title = "Aether Studio"
            w.center()
            let web = WKWebView(frame: w.contentView!.bounds, configuration: makeConfig(studio: true))
            web.autoresizingMask = [.width, .height]
            w.contentView?.addSubview(web)
            web.load(URLRequest(url: URL(string: "aether://app/studio.html?app=1")!))
            studio = w; studioWeb = web
        }
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
        studio?.delegate = self
        studio?.makeKeyAndOrderFront(nil)
    }
    func windowWillClose(_ n: Notification) {
        if (n.object as? NSWindow) === studio { NSApp.setActivationPolicy(.accessory) }
    }
    func applicationDidResignActive(_ n: Notification) {
        if studio?.isVisible != true && !NSApp.windows.contains(where: { $0.isVisible && !($0 is WallWindow) && $0.level == .normal }) { NSApp.setActivationPolicy(.accessory) }
    }

    func sendDisplays() {
        let list: [[String: Any]] = walls.map { w in
            let s = w.display, f = s.frame, k = s.backingScaleFactor
            var d: [String: Any] = ["key": w.key, "name": s.localizedName, "size": "\(Int(f.width * k)) × \(Int(f.height * k))"]
            if let p = Prefs.perDisplay[w.key], let id = p["id"] { d["preset"] = id }
            return d
        }
        js(studioWeb, "window.__displays&&__displays(\(jsonString(list)),'\(Prefs.mode)')")
    }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let b = message.body as? [String: Any], let cmd = b["cmd"] as? String else { return }
        switch cmd {
        case "ready":
            let medias = Prefs.medias.map { ["id": $0["id"] ?? "", "name": $0["name"] ?? "", "kind": $0["kind"] ?? "video", "url": "aether://media/\($0["id"] ?? "")"] }
            var settings = Prefs.settings
            settings["login"] = SMAppService.mainApp.status == .enabled
            settings["autoUpdate"] = Prefs.setting("autoUpdate")
            settings["updates"] = updater.source != nil
            settings["version"] = version
            let boot: [String: Any] = ["settings": settings, "mode": Prefs.mode, "medias": medias, "mine": Prefs.mine, "playlists": Prefs.playlists]
            js(studioWeb, "__boot(\(jsonString(boot)))")
            sendDisplays()
        case "apply":
            guard let p = b["preset"] as? [String: Any] else { return }
            let target = b["display"] as? String ?? "all"
            if target == "all" { Prefs.preset = p; if Prefs.mode == "each" { var pd = Prefs.perDisplay; walls.forEach { pd[$0.key] = p }; Prefs.perDisplay = pd } }
            else { var pd = Prefs.perDisplay; pd[target] = p; Prefs.perDisplay = pd; Prefs.mode = "each" }
            applyAll(); sendDisplays()
        case "import": importMedia(select: b["select"] as? Bool ?? false, system: b["system"] as? Bool ?? false)
        case "checkUpdates": checkUpdates()
        case "saveMine":
            if let p = b["preset"] as? [String: Any] { var m = Prefs.mine; m.insert(p, at: 0); Prefs.mine = m }
        case "playlists":
            if let pls = b["playlists"] as? [[String: Any]] {
                let wasOn = activePlaylist()?["id"] as? String
                Prefs.playlists = pls
                schedulePlaylist()
                if let now = activePlaylist()?["id"] as? String, now != wasOn { playIndex = -1; stepPlaylist() }
            }
        case "displayMode":
            if let m = b["mode"] as? String { Prefs.mode = m; applyAll(); sendDisplays() }
        case "settings":
            guard let s = b["settings"] as? [String: Any] else { return }
            let oldQ = Prefs.num("quality", 1.25)
            var keep = s; keep["touch"] = Prefs.settings["touch"]; Prefs.settings = keep
            buildTouch()
            if let login = s["login"] as? Bool {
                if login && SMAppService.mainApp.status != .enabled { try? SMAppService.mainApp.register() }
                if !login && SMAppService.mainApp.status == .enabled { try? SMAppService.mainApp.unregister() }
            }
            if !Prefs.setting("react") { walls.forEach { js($0.web, "__ptr(-1,-1,0)") } }
            if Prefs.num("quality", 1.25) != oldQ { buildWalls(fresh: true) } else { updatePause(); applyAll() }
        default: break
        }
    }
}
