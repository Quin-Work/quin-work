// macOS 全局热键键盘钩子 helper（CGEventTap，down/up 两相 + 吞键）。
// 协议：quin-keyboard-hook [--keycode 61] [--modifiers ctrl,alt,shift,cmd] [--no-swallow]
// stdout 每行一行 JSON：{"type":"down"} / {"type":"up"}；
// 创建 tap 失败时输出 {"type":"error","reason":"accessibility"|"tap-create-failed"} 后退出。
// - 裸键模式（无 --modifiers）：右 Option 默认 keycode=61；修饰键按下/抬起走 flagsChanged。
// - 组合键模式（--modifiers 非空）：主键 keycode + 精确修饰匹配（忽略 CapsLock/Fn 等非修饰位）；
//   长按的 auto-repeat 事件只吞不发 down；keyUp 按「按下状态」判断归属（松手顺序可能先松修饰）。
// 需要「辅助功能」授权（由主进程负责发起提示），未授权时主进程不降级到错误键位，而是把
// 「需要授权」状态上报给界面引导用户。
import ApplicationServices
import CoreGraphics
import Foundation

var targetKeyCode: Int64 = 61
var swallow = true
var modifierFlags: CGEventFlags = []
var isCombo = false
/// 组合键模式下主键是否处于按下状态（用于去重 repeat、并在 keyUp 时判定归属）。
var comboKeyIsDown = false
let arguments = CommandLine.arguments
var index = 1
while index < arguments.count {
    if arguments[index] == "--keycode", index + 1 < arguments.count, let value = Int64(arguments[index + 1]) {
        targetKeyCode = value
        index += 2
        continue
    }
    if arguments[index] == "--modifiers", index + 1 < arguments.count {
        for token in arguments[index + 1].split(separator: ",") {
            switch token {
            case "ctrl": modifierFlags.insert(.maskControl)
            case "alt": modifierFlags.insert(.maskAlternate)
            case "shift": modifierFlags.insert(.maskShift)
            case "cmd": modifierFlags.insert(.maskCommand)
            default: break
            }
        }
        isCombo = !modifierFlags.isEmpty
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

// 只比较四个真修饰位：CapsLock(maskAlphaShift)、Fn(maskSecondaryFn) 等不参与「精确匹配」。
let relevantModifierMask: CGEventFlags = [.maskControl, .maskAlternate, .maskShift, .maskCommand]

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
    if isCombo {
        guard keyCode == targetKeyCode else {
            return Unmanaged.passUnretained(event)
        }
        switch type {
        case .keyDown:
            let modifiers = event.flags.intersection(relevantModifierMask)
            guard modifiers == modifierFlags else {
                // 修饰不匹配（如只按了主键）：不吞，交给前台应用。
                return Unmanaged.passUnretained(event)
            }
            let isRepeat = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
            if !comboKeyIsDown {
                comboKeyIsDown = true
                if !isRepeat {
                    emit("down")
                }
            }
            return swallow ? nil : Unmanaged.passUnretained(event)
        case .keyUp:
            // 松开主键时修饰键可能已经先松开，flags 不可靠：按按下状态判断这次 up 是否属于本热键。
            guard comboKeyIsDown else {
                return Unmanaged.passUnretained(event)
            }
            comboKeyIsDown = false
            emit("up")
            return swallow ? nil : Unmanaged.passUnretained(event)
        default:
            return Unmanaged.passUnretained(event)
        }
    }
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
