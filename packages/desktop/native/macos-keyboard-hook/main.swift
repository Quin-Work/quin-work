// macOS 全局热键键盘钩子 helper（CGEventTap，down/up 两相 + 吞键）。
// 协议：quin-keyboard-hook [--keycode 61] [--no-swallow]
// stdout 每行一行 JSON：{"type":"down"} / {"type":"up"}；
// 创建 tap 失败时输出 {"type":"error","reason":"accessibility"|"tap-create-failed"} 后退出。
// 右 Option 默认 keycode=61；需要「辅助功能」授权（由主进程负责发起提示），未授权时主进程
// 不降级到错误键位，而是把「需要授权」状态上报给界面引导用户。
import ApplicationServices
import CoreGraphics
import Foundation

var targetKeyCode: Int64 = 61
var swallow = true
let arguments = CommandLine.arguments
var index = 1
while index < arguments.count {
    if arguments[index] == "--keycode", index + 1 < arguments.count, let value = Int64(arguments[index + 1]) {
        targetKeyCode = value
        index += 2
        continue
    }
    if arguments[index] == "--no-swallow" {
        swallow = false
    }
    index += 1
}

func emit(_ type: String) {
    print("{\"type\":\"\(type)\"}")
    fflush(stdout)
}

func emitError(_ reason: String) {
    print("{\"type\":\"error\",\"reason\":\"\(reason)\"}")
    fflush(stdout)
}

// 系统超时或用户输入（锁屏 / 安全输入切换）会停用 tap；不重新启用的话之后永远收不到事件。
var activeTap: CFMachPort?

let mask = (1 << CGEventType.keyDown.rawValue) | (1 << CGEventType.keyUp.rawValue) |
    (1 << CGEventType.flagsChanged.rawValue)
let userInfo = Unmanaged.passUnretained(NSObject()).toOpaque()

let callback: CGEventTapCallBack = { _, type, event, _ in
    if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
        if let tap = activeTap {
            CGEvent.tapEnable(tap: tap, enable: true)
        }
        return Unmanaged.passUnretained(event)
    }
    let keyCode = event.getIntegerValueField(.keyboardEventKeycode)
    if keyCode == targetKeyCode {
        switch type {
        case .keyDown:
            emit("down")
            return swallow ? nil : Unmanaged.passUnretained(event)
        case .keyUp:
            emit("up")
            return swallow ? nil : Unmanaged.passUnretained(event)
        case .flagsChanged:
            // Option 是修饰键：按下/抬起只产生 flagsChanged。左右 Option 共用 maskAlternate
            // 标志，不能只看 flags（左 Option 按着时松开右 Option 会被误判为仍按下），
            // 这里直接查询右 Option 的真实按键状态。
            let isDown = CGEventSource.keyState(
                .combinedSessionState,
                key: CGKeyCode(truncatingIfNeeded: targetKeyCode)
            )
            emit(isDown ? "down" : "up")
            return swallow ? nil : Unmanaged.passUnretained(event)
        default:
            break
        }
    }
    return Unmanaged.passUnretained(event)
}

// 单值写法：新版 SDK 的 CGEventTapOptions 不一定支持数组字面量（[.defaultTap] 会报
// 「cannot convert value of type '[Any]'」，`.defaultTap` 在 OptionSet / 普通静态成员两种形态下都能用。
let options: CGEventTapOptions = .defaultTap
guard let tap = CGEvent.tapCreate(
    tap: .cgSessionEventTap,
    place: .headInsertEventTap,
    options: options,
    eventsOfInterest: CGEventMask(mask),
    callback: callback,
    userInfo: userInfo
) else {
    if !AXIsProcessTrusted() {
        emitError("accessibility")
        FileHandle.standardError.write(Data("CGEventTapCreate failed: 请授予辅助功能权限\n".utf8))
    } else {
        emitError("tap-create-failed")
        FileHandle.standardError.write(Data("CGEventTapCreate failed\n".utf8))
    }
    exit(1)
}
activeTap = tap
let source = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
CFRunLoopAddSource(CFRunLoopGetCurrent(), source, .commonModes)
CGEvent.tapEnable(tap: tap, enable: true)
CFRunLoopRun()
