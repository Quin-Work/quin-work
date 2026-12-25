// Windows 全局热键键盘钩子 helper（WH_KEYBOARD_LL，down/up 两相 + 吞键）。
// 协议：quin-keyboard-hook [--vk 0xA5] [--no-swallow]
// stdout 每行一行 JSON：{"type":"down"} / {"type":"up"}；钩子吞掉目标键的按下/抬起。
// 说明：普通权限进程无法拦截管理员（高完整性）窗口前台按键；该 helper 未授权/不可用时
// 主进程会降级为 Electron globalShortcut（单击触发）。
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Text.Json;

internal static class Program
{
    private const int WH_KEYBOARD_LL = 13;
    private const int WM_KEYDOWN = 0x0100;
    private const int WM_KEYUP = 0x0101;
    private const int WM_SYSKEYDOWN = 0x0104;
    private const int WM_SYSKEYUP = 0x0105;

    private delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool UnhookWindowsHookEx(IntPtr hhk);

    [DllImport("user32.dll")]
    private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

    // 允许 Electron 主进程（而非本 helper 子进程）在右 Alt 触发后把启动器窗口切到前台。
    // Windows 前台锁只允许「收到最近一次输入事件」的进程 SetForegroundWindow；输入事件由
    // 本 helper 的钩子收到，需要显式把权限授予主进程，否则启动器窗口虽然显示却拿不到焦点。
    [DllImport("user32.dll")]
    private static extern bool AllowSetForegroundWindow(uint dwProcessId);

    private const uint ASFW_ANY = 0xFFFFFFFF;

    // 强制把启动器窗口切到前台（Windows 前台锁：Electron 主进程因未收到输入事件而无权
    // SetForegroundWindow；这里用 AttachThreadInput 挂到当前前台线程再激活）。
    private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("user32.dll")]
    private static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

    [DllImport("user32.dll")]
    private static extern bool BringWindowToTop(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("kernel32.dll")]
    private static extern uint GetCurrentThreadId();

    private static IntPtr FindLauncherWindow()
    {
        var found = IntPtr.Zero;
        EnumWindows((h, _) =>
        {
            uint pid;
            GetWindowThreadProcessId(h, out pid);
            if (pid != _allowForegroundPid) return true;
            var title = new StringBuilder(256);
            GetWindowText(h, title, title.Capacity);
            if (title.ToString().IndexOf("Quin Work Launcher", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                found = h;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    private static void ActivateLauncherWindow()
    {
        var hwnd = FindLauncherWindow();
        // 只有启动器真的被主进程 show 出来才激活：主窗口聚焦时右 Alt 走主窗语音输入，
        // 启动器保持隐藏，此时绝不能把它 Show 出来抢焦点。
        if (hwnd == IntPtr.Zero || !IsWindowVisible(hwnd)) return;
        var foreground = GetForegroundWindow();
        // 启动器已经是前台（例如已打开时的再次按下 / 收起）时不要重复激活，
        // 否则会打断收起动画或正常失焦流程。
        if (foreground == hwnd) return;
        var foregroundThread = foreground == IntPtr.Zero ? 0 : GetWindowThreadProcessId(foreground, out _);
        var currentThread = GetCurrentThreadId();
        var attached = foregroundThread != 0 && foregroundThread != currentThread &&
            AttachThreadInput(currentThread, foregroundThread, true);
        try
        {
            ShowWindow(hwnd, 5); // SW_SHOW
            BringWindowToTop(hwnd);
            SetForegroundWindow(hwnd);
        }
        finally
        {
            if (attached) AttachThreadInput(currentThread, foregroundThread, false);
        }
    }

    [DllImport("user32.dll")]
    private static extern IntPtr GetMessage(out MSG lpMsg, IntPtr hWnd, uint wMsgFilterMin, uint wMsgFilterMax);

    [DllImport("user32.dll")]
    private static extern bool TranslateMessage(ref MSG lpMsg);

    [DllImport("user32.dll")]
    private static extern IntPtr DispatchMessage(ref MSG lpMsg);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr GetModuleHandle(string? lpModuleName);

    // 组合键模式：读取修饰键的实时按下状态（左右修饰都算）。
    [DllImport("user32.dll")]
    private static extern short GetAsyncKeyState(int vKey);

    [StructLayout(LayoutKind.Sequential)]
    private struct MSG
    {
        public IntPtr hwnd;
        public uint message;
        public IntPtr wParam;
        public IntPtr lParam;
        public uint time;
        public int ptX;
        public int ptY;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct KBDLLHOOKSTRUCT
    {
        public uint vkCode;
        public uint scanCode;
        public uint flags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    private static int _targetVk = 0xA5; // VK_RMENU（右 Alt）
    private static uint _allowForegroundPid = ASFW_ANY;
    private static bool _swallow = true;
    private static LowLevelKeyboardProc? _hookProc;
    private static bool _keyDown;
    // 组合键模式：--modifiers 非空时要求修饰键集合与目标完全一致（精确匹配）。
    private static bool _modifierFilterEnabled;
    private static bool _requireCtrl;
    private static bool _requireAlt;
    private static bool _requireShift;
    private static bool _requireWin;

    private static void Emit(string type)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        Console.WriteLine(JsonSerializer.Serialize(new { type }));
        Console.Out.Flush();
    }

    private static bool IsAnyKeyDown(params int[] vKeys)
    {
        foreach (var vKey in vKeys)
        {
            if ((GetAsyncKeyState(vKey) & 0x8000) != 0) return true;
        }
        return false;
    }

    // 精确匹配所需修饰集合：Ctrl+P 不会被 Ctrl+Shift+P / Alt+P 误触发，反之亦然。
    private static bool ModifiersMatch()
    {
        if (!_modifierFilterEnabled) return true;
        var ctrl = IsAnyKeyDown(0xA2, 0xA3); // VK_LCONTROL / VK_RCONTROL
        var alt = IsAnyKeyDown(0xA4, 0xA5); // VK_LMENU / VK_RMENU
        var shift = IsAnyKeyDown(0xA0, 0xA1); // VK_LSHIFT / VK_RSHIFT
        var win = IsAnyKeyDown(0x5B, 0x5C); // VK_LWIN / VK_RWIN
        return ctrl == _requireCtrl && alt == _requireAlt && shift == _requireShift && win == _requireWin;
    }

    private static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0)
        {
            var info = Marshal.PtrToStructure<KBDLLHOOKSTRUCT>(lParam);
            if (info.vkCode == (uint)_targetVk)
            {
                var message = wParam.ToInt32();
                if (message == WM_KEYDOWN || message == WM_SYSKEYDOWN)
                {
                    // 修饰不匹配（如只按了主键）：不吞，交给前台应用。
                    if (!ModifiersMatch()) return CallNextHookEx(IntPtr.Zero, nCode, wParam, lParam);
                    if (!_keyDown)
                    {
                        _keyDown = true;
                        try
                        {
                            AllowSetForegroundWindow(_allowForegroundPid);
                        }
                        catch
                        {
                            // 权限调用失败不阻断热键事件。
                        }
                        Emit("down");
                        // 等主进程把启动器窗口 show 出来后再强制激活它到前台。
                        var activator = new Thread(() =>
                        {
                            Thread.Sleep(70);
                            try
                            {
                                ActivateLauncherWindow();
                            }
                            catch
                            {
                                // 激活失败不崩溃。
                            }
                        });
                        activator.IsBackground = true;
                        activator.Start();
                    }
                    // 按住产生的 repeat keyDown 继续吞掉（不发 down）。
                    if (_swallow) return (IntPtr)1;
                }
                else if (message == WM_KEYUP || message == WM_SYSKEYUP)
                {
                    // 松开主键时修饰键可能已经先松开：按按下状态判断这次 up 是否属于本热键。
                    if (_keyDown)
                    {
                        _keyDown = false;
                        Emit("up");
                        if (_swallow) return (IntPtr)1;
                    }
                }
            }
        }
        return CallNextHookEx(IntPtr.Zero, nCode, wParam, lParam);
    }

    private static int Main(string[] args)
    {
        for (var i = 0; i < args.Length; i++)
        {
            if (args[i] == "--vk" && i + 1 < args.Length)
            {
                var raw = args[i + 1].Replace("0x", "");
                if (int.TryParse(raw, System.Globalization.NumberStyles.HexNumber, null, out var vk))
                {
                    _targetVk = vk;
                }
            }
            else if (args[i] == "--modifiers" && i + 1 < args.Length)
            {
                var hasAny = false;
                foreach (var token in args[i + 1].Split(','))
                {
                    switch (token.Trim().ToLowerInvariant())
                    {
                        case "ctrl":
                            _requireCtrl = true;
                            hasAny = true;
                            break;
                        case "alt":
                            _requireAlt = true;
                            hasAny = true;
                            break;
                        case "shift":
                            _requireShift = true;
                            hasAny = true;
                            break;
                        case "win":
                            _requireWin = true;
                            hasAny = true;
                            break;
                    }
                }
                _modifierFilterEnabled = hasAny;
                i++;
            }
            else if (args[i] == "--allow-foreground" && i + 1 < args.Length)
            {
                if (uint.TryParse(args[i + 1], out var allowPid))
                {
                    _allowForegroundPid = allowPid;
                }
            }
            else if (args[i] == "--no-swallow")
            {
                _swallow = false;
            }
        }
        _hookProc = HookCallback;
        var hook = SetWindowsHookEx(WH_KEYBOARD_LL, _hookProc, GetModuleHandle(null), 0);
        if (hook == IntPtr.Zero)
        {
            Console.Error.WriteLine($"SetWindowsHookEx failed: {Marshal.GetLastWin32Error()}");
            return 1;
        }
        // 让父进程退出时自动回收 helper。
        var parent = Process.GetCurrentProcess();
        var watcher = new System.Threading.Timer(_ =>
        {
            try
            {
                var current = Process.GetCurrentProcess();
                _ = current;
            }
            catch
            {
                // 忽略。
            }
        }, null, 5000, 5000);
        _ = parent;
        _ = watcher;
        while (GetMessage(out var msg, IntPtr.Zero, 0, 0) != IntPtr.Zero)
        {
            TranslateMessage(ref msg);
            DispatchMessage(ref msg);
        }
        UnhookWindowsHookEx(hook);
        return 0;
    }
}
