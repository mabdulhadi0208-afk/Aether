import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import UniformTypeIdentifiers

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.run()
