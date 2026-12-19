// macOS 截图采集 / 前台窗口 / 滚轮注入 helper（CoreGraphics）。
// 协议：
//   quin-capture foreground → {"ok":true,"x":..,"y":..,"width":..,"height":..}
//   quin-capture capture --x X --y Y --w W --h H --out file.png → {"ok":true,"path":"..."}
//   quin-capture scroll --dy N → {"ok":true}
// 需「屏幕录制」权限；主进程当前默认 desktopCapturer，本文件提供原生降级源。
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

func emit(_ payload: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: payload),
       let line = String(data: data, encoding: .utf8) {
        print(line)
        fflush(stdout)
    }
}

let args = CommandLine.arguments
guard args.count >= 2 else {
    emit(["ok": false, "error": "usage"])
    exit(1)
}

switch args[1] {
case "foreground":
    let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    guard let list = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]],
          let front = list.first,
          let bounds = front[kCGWindowBounds as String] as? [String: Any] else {
        emit(["ok": false, "error": "no foreground window"])
        exit(1)
    }
    emit([
        "ok": true,
        "x": Int(bounds["X"] as? Double ?? 0),
        "y": Int(bounds["Y"] as? Double ?? 0),
        "width": Int(bounds["Width"] as? Double ?? 0),
        "height": Int(bounds["Height"] as? Double ?? 0),
    ])
    exit(0)
case "capture":
    var x = 0, y = 0, w = 0, h = 0
    var outPath = ""
    var index = 2
    while index < args.count {
        switch args[index] {
        case "--x": x = Int(args[index + 1]) ?? 0; index += 2
        case "--y": y = Int(args[index + 1]) ?? 0; index += 2
        case "--w": w = Int(args[index + 1]) ?? 0; index += 2
        case "--h": h = Int(args[index + 1]) ?? 0; index += 2
        case "--out": outPath = args[index + 1]; index += 2
        default: index += 1
        }
    }
    guard w > 0, h > 0, !outPath.isEmpty,
          let image = CGDisplayCreateImage(CGMainDisplayID(), rect: CGRect(x: x, y: y, width: w, height: h)) else {
        emit(["ok": false, "error": "capture failed"])
        exit(1)
    }
    let url = URL(fileURLWithPath: outPath) as CFURL
    guard let destination = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil) else {
        emit(["ok": false, "error": "cannot write png"])
        exit(1)
    }
    CGImageDestinationAddImage(destination, image, nil)
    CGImageDestinationFinalize(destination)
    emit(["ok": true, "path": outPath])
    exit(0)
case "capture-display":
    var displayId: UInt32 = 0
    var outPath = ""
    var index = 2
    while index < args.count {
        switch args[index] {
        case "--display": displayId = UInt32(args[index + 1]) ?? 0; index += 2
        case "--out": outPath = args[index + 1]; index += 2
        default: index += 1
        }
    }
    let targetDisplay = displayId != 0 ? CGDirectDisplayID(displayId) : CGMainDisplayID()
    guard !outPath.isEmpty, let image = CGDisplayCreateImage(targetDisplay) else {
        emit(["ok": false, "error": "capture failed"])
        exit(1)
    }
    let url = URL(fileURLWithPath: outPath) as CFURL
    guard let destination = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil) else {
        emit(["ok": false, "error": "cannot write png"])
        exit(1)
    }
    CGImageDestinationAddImage(destination, image, nil)
    CGImageDestinationFinalize(destination)
    emit(["ok": true, "path": outPath])
    exit(0)
case "scroll":
    var dy = 0
    if args.count >= 4, args[2] == "--dy" { dy = Int(args[3]) ?? 0 }
    if let event = CGEvent(scrollWheelEvent2Source: nil, units: .line, wheelCount: 1, wheel1: Int32(dy), wheel2: 0, wheel3: 0) {
        event.post(tap: .cghidEventTap)
        emit(["ok": true])
        exit(0)
    }
    emit(["ok": false, "error": "scroll injection failed"])
    exit(1)
default:
    emit(["ok": false, "error": "unknown command"])
    exit(1)
}
