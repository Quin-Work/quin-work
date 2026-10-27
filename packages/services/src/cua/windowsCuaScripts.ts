/**
 * Windows Computer Use 的 **PowerShell 脚本区**（PRD FR-7）。
 *
 * 从 `windowsCuaCapabilities` 拆出来（那个文件顶到了 400 行上限）：这里是**静态文本 + 拼装**，
 * 与"能力怎么暴露、参数怎么校验"是两件事，分开之后两边都更好读。
 *
 * 一条不能破的纪律：**动态值一律通过 `$quinArgN` 传入**（由 `buildEncodedPowerShellArgs` 编码），
 * 绝不出现在脚本文本里——见主文件顶部第 1 条安全规则。
 */

import { CUA_PROGRESS_MARKER_PREFIX } from "./windowsCuaCaptureDiagnostics.js";

// ---- 脚本（**全部是静态文本**；动态值一律通过 `$quinArgN` 传入） ----

/** 进度标记：只写阶段/操作/节点数，**绝不写控件文本或窗口标题**（见诊断模块）。 */
function progressMarker(input: {
  readonly expression: string;
  readonly op: string;
  readonly phase: string;
}): string {
  return (
    `[Console]::Error.WriteLine(('${CUA_PROGRESS_MARKER_PREFIX} phase=${input.phase} op=${input.op} nodes={0}' -f ${input.expression}));`
  );
}

/**
 * 窗口清单：`handle<TAB>pid<TAB>x<TAB>y<TAB>w<TAB>h<TAB>cloaked<TAB>iconic<TAB>path<TAB>title`。
 *
 * 为什么要 `cloaked`：UWP 挂起时 DWM 会把窗口标成 cloaked（屏幕上没有像素），
 * 但 `IsWindowVisible` 仍是 true、`IsIconic` 是 false。不标出来的话，调用方会把一个
 * 看不见也点不到的窗口当成"正常窗口"（上游实测：挂起的设置页 UIA 树只剩 1 个元素）。
 */
export const WINDOW_LIST_SCRIPT = [
  "Add-Type -AssemblyName System.Windows.Forms;",
  // 用 P/Invoke 拿窗口矩形与 cloaked：Get-Process 只给 MainWindowHandle，其它都不给。
  "$src=@'",
  "using System;using System.Runtime.InteropServices;using System.Text;",
  "public struct RECT{public int Left;public int Top;public int Right;public int Bottom;}",
  "public class QuinWin{",
  '  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);',
  '  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);',
  '  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);',
  // DWMWA_CLOAKED=14：0 表示没被挂起，2 是 DWM_CLOAKED_SHELL（UWP 挂起）。
  '  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attr, out int value, int size);',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $src;",
  "Get-Process | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object {",
  "  $h=$_.MainWindowHandle; if (-not [QuinWin]::IsWindowVisible($h)) { return };",
  "  $r=New-Object RECT; [void][QuinWin]::GetWindowRect($h,[ref]$r);",
  // DWMWA_CLOAKED=14 是**位掩码**（1=APP、2=SHELL、4=INHERITED），不是布尔值：
  // 这里统一压成 0/1，解析侧只认布尔语义（2 这类值曾让解析盘错列，真机踩过）。
  "  $cloaked=0; $c=[int]0; try { if ([QuinWin]::DwmGetWindowAttribute($h,14,[ref]$c,4) -eq 0 -and $c -ne 0) { $cloaked=1 } } catch {};",
  "  $iconic=0; if ([QuinWin]::IsIconic($h)) { $iconic=1 };",
  // 路径拿不到（系统进程）就留空：解析侧据此不猜身份。
  "  $path=''; try { $path=$_.Path } catch {};",
  // 分隔符必须用**双引号**的格式串：单引号里 PowerShell 不解析反引号转义，
  // 那样输出会字面包含反引号加 t 而不是制表符，解析侧于是永远拿到 0 个窗口（真机踩过）。
  '  "{0}`t{1}`t{2}`t{3}`t{4}`t{5}`t{6}`t{7}`t{8}`t{9}" -f $h.ToInt64(), $_.Id, $r.Left, $r.Top, ($r.Right-$r.Left), ($r.Bottom-$r.Top), $cloaked, $iconic, $path, $_.MainWindowTitle',
  "}",
].join("\n");

/**
 * 已安装应用清单（`shell:AppsFolder`）：`name<TAB>aumid<TAB>targetPath`。
 *
 * 上游实测这条通道在本机 134 条、约 280ms；调用方要缓存（见 `windowsCuaAppSurface`）。
 * 只读三个属性，不碰注册表、不装任何东西。
 */
export const INSTALLED_APPLICATIONS_SCRIPT = [
  "$shell=New-Object -ComObject Shell.Application;",
  "$folder=$shell.NameSpace('shell:AppsFolder');",
  "if ($null -eq $folder) { [Console]::Error.WriteLine('无法打开 shell:AppsFolder'); exit 4 };",
  "foreach ($item in $folder.Items()) {",
  "  $name=[string]$item.Name; $aumid=''; $target='';",
  "  try { $a=[string]$item.ExtendedProperty('System.AppUserModel.ID'); if ($a) { $aumid=$a } } catch {};",
  "  try { $t=[string]$item.ExtendedProperty('System.Link.TargetParsingPath'); if ($t) { $target=$t } } catch {};",
  // 制表符/换行会把 TSV 结构弄坏：先压成空格（名字保留可读性）。
  "  $name=$name -replace \"[`t`r`n]\",' '; $aumid=$aumid -replace \"[`t`r`n]\",' '; $target=$target -replace \"[`t`r`n]\",' ';",
  '  "{0}`t{1}`t{2}" -f $name,$aumid,$target',
  "}",
].join("\n");

/**
 * 按 AUMID 拉起：`IApplicationActivationManager::ActivateApplication(AO_NONE)`。
 *
 * **不抢焦点**是上游两次独立测量的结果（含冷启动），不是我们抑制出来的——
 * Windows 上根本不存在可用的抑制机制（`PreventActivation` 是诚实的 no-op）。
 * 输出 `pid<TAB>foregroundChanged`；`foregroundChanged` 是**实测**（前后台窗口是否变化），
 * 不是归因证明：期间别的窗口也可能抢走前台，所以调用方只能说"测到变化"。
 */
export const ACTIVATE_APPLICATION_SCRIPT = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  '[ComImport, Guid("2e941141-7f97-4756-ba1d-9decde894a3d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  "public interface IQuinAppActivationManager{",
  "  [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string appUserModelId,[MarshalAs(UnmanagedType.LPWStr)] string arguments,int options,out uint processId);",
  "  [PreserveSig] int ActivateForFile([MarshalAs(UnmanagedType.LPWStr)] string appUserModelId,IntPtr itemArray,[MarshalAs(UnmanagedType.LPWStr)] string verb,out uint processId);",
  "  [PreserveSig] int ActivateForProtocol([MarshalAs(UnmanagedType.LPWStr)] string appUserModelId,IntPtr itemArray,out uint processId);",
  "}",
  '[ComImport, Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C")]',
  "public class QuinAppActivationManager{}",
  "public class QuinActivate{",
  '  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();',
  "  public static int Activate(string aumid,out uint pid){",
  "    pid=0; var manager=(IQuinAppActivationManager)new QuinAppActivationManager();",
  // AO_NONE=0：不要求任何 UI 选项（也就是不做过任何"后台化"处理——那条路不存在）。
  "    return manager.ActivateApplication(aumid,null,0,out pid);",
  "  }",
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "$before=[QuinActivate]::GetForegroundWindow();",
  "$procId=[uint32]0;",
  "$hr=[QuinActivate]::Activate($quinArg0,[ref]$procId);",
  "if ($hr -lt 0) { [Console]::Error.WriteLine(('ActivateApplication 失败 hr=0x{0:X8}' -f $hr)); exit 5 };",
  "Start-Sleep -Milliseconds 1200;",
  "$after=[QuinActivate]::GetForegroundWindow();",
  "$changed=0; if ($before -ne $after) { $changed=1 };",
  '"{0}`t{1}" -f $procId, $changed',
].join("\n");

/**
 * 按 `.exe` 目标拉起：`ProcessStartInfo` + `UseShellExecute=$false`，也就是 **CreateProcess**。
 *
 * 这条路径**会抢焦点**（上游实测 `FOREGROUND_CHANGED=true`，`SW_SHOWNOACTIVATE` 也拦不住——
 * 应用自己会调 `SetForegroundWindow`）。我们不尝试抑制，只如实测量并回报。
 * 带协议（`ms-settings:`）的目标走 `LAUNCH_SCRIPT`（ShellExecute），那条路不测量前台。
 */
export const CREATE_PROCESS_SCRIPT = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  "public class QuinFocus{",
  '  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "$before=[QuinFocus]::GetForegroundWindow();",
  "$info=New-Object System.Diagnostics.ProcessStartInfo;",
  "$info.FileName=$quinArg0;",
  "$info.UseShellExecute=$false;",
  "$p=[System.Diagnostics.Process]::Start($info);",
  "if ($null -eq $p) { [Console]::Error.WriteLine('CreateProcess 没有返回进程句柄'); exit 6 };",
  "Start-Sleep -Milliseconds 1200;",
  "$after=[QuinFocus]::GetForegroundWindow();",
  "$changed=0; if ($before -ne $after) { $changed=1 };",
  '"{0}`t{1}" -f $p.Id, $changed',
].join("\n");

/** 恢复最小化窗口（`SW_RESTORE`）。**会改变用户桌面并可能抢焦点**，只由显式取像素的调用触发。 */
export const RESTORE_WINDOW_SCRIPT = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  "public class QuinRestore{",
  '  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);',
  '  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "$h=[IntPtr][int64]$quinArg0;",
  "if (-not [QuinRestore]::IsIconic($h)) { Write-Output 'ok not_iconic'; exit 0 };",
  // SW_RESTORE=9。不做 SetForegroundWindow：能不能拿到前台由系统决定，我们不假装能控制。
  "[void][QuinRestore]::ShowWindow($h,9);",
  "Write-Output 'ok restored';",
].join("\n");


/**
 * 截图脚本（PRD FR-7.8：密码框不进截图）。
 *
 * 顺序是有意的：**先找出敏感区域 → 再截图 → 就地涂黑 → 才存盘**。
 * 未屏蔽的图**从不落地**（既不在临时文件里，也不进内存快照），所以"忘了屏蔽"这种事没法发生。
 *
 * 怎么找密码框（这一段是真机试出来的，别按直觉改）：
 * - 判据是 UI Automation 的 `IsPassword`（系统级事实，不按标题猜）；
 * - **不能用 `PropertyCondition` 去搜**：本机实测 `FindAll(..., PropertyCondition(IsPasswordProperty, true))`
 *   直接抛 `ArgumentNullException`（很多 provider 不支持拿这个属性当过滤条件）；
 *   只能**逐窗口枚举后代再逐个读属性**。本机实测：31 个顶层窗口、2372 个元素、约 790ms，
 *   相对一次截图本身（几百毫秒）是能接受的代价；
 * - **枚举不进去的窗口，整扇遮掉**（保守屏蔽）：升级权限的窗口、挂起的进程都可能走不进去，
 *   放它过去就等于把可能含密码的画面交出去；连窗口矩形都拿不到时才整条失败（`exit 3`）；
 * - 元素数超过上限（20000）也直接失败：宁可没有截图，也不要一张"可能没搜全"的图。
 *
 * 已知边界（如实写下来，别让注释比实现更乐观）：只认 UIA 认得的密码框——
 * WPF / UWP / 浏览器（Chromium 系）都认；老式 WinForms 的 `UseSystemPasswordChar` 文本框
 * **本机实测 `IsPassword=false`**（MSAA 桥不报这个状态），所以它挡不住；
 * 自绘控件与网页里的支付字段同样可能不在 UIA 树里，这两类要靠后续的元素寻址（FR-7.5）与调用方谨慎补齐。
 */
export const SCREENSHOT_SCRIPT = [
  "Add-Type -AssemblyName System.Windows.Forms,System.Drawing;",
  "Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;",
  "$path=$quinArg0;",
  "$maxElements=20000;",
  "$mask=@();",
  "$elements=0;",
  "try {",
  "  $trueCond=[System.Windows.Automation.Condition]::TrueCondition;",
  "  $root=[System.Windows.Automation.AutomationElement]::RootElement;",
  // 阶段标记（超时诊断用）：只报阶段与节点数，**不报任何控件文本或窗口标题**。
  `  ${progressMarker({ expression: "0", op: "RootElement.FindAll", phase: "window_enumerate" })}`,
  "  $windows=$root.FindAll([System.Windows.Automation.TreeScope]::Children,$trueCond);",
  "  foreach ($w in $windows) {",
  "    $windowRect=$null;",
  "    try { $windowRect=$w.Current.BoundingRectangle } catch { $windowRect=$null };",
  "    $walked=$false;",
  "    try {",
  `      ${progressMarker({ expression: "$elements", op: "Element.FindAll", phase: "element_scan" })}`,
  "      $desc=$w.FindAll([System.Windows.Automation.TreeScope]::Descendants,$trueCond);",
  "      $walked=$true;",
  "      foreach ($el in $desc) {",
  "        $elements=$elements+1;",
  "        if ($elements -gt $maxElements) { [Console]::Error.WriteLine('元素数超过上限，无法保证搜全敏感字段'); exit 3 };",
  "        try {",
  "          if ($el.Current.IsPassword) {",
  "            $r=$el.Current.BoundingRectangle;",
  "            if (-not $r.IsEmpty) { $mask+=$r };",
  "          }",
  "        } catch {}",
  "      }",
  "    } catch { $walked=$false };",
  "    if (-not $walked) {",
  "      if ($null -eq $windowRect -or $windowRect.IsEmpty) {",
  "        [Console]::Error.WriteLine('有窗口既枚举不进去、也拿不到矩形，无法确认敏感字段位置');",
  "        exit 3;",
  "      };",
  "      $mask+=$windowRect;",
  "    }",
  "  }",
  "} catch {",
  "  [Console]::Error.WriteLine('无法枚举敏感字段：' + $_.Exception.Message);",
  "  exit 3;",
  "}",
  "$b=[System.Windows.Forms.SystemInformation]::VirtualScreen;",
  `${progressMarker({ expression: "$elements", op: "Graphics.CopyFromScreen", phase: "screen_copy" })}`,
  "$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height;",
  "$g=[System.Drawing.Graphics]::FromImage($bmp);",
  "$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);",
  "$brush=New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::Black);",
  "$masked=0;",
  "foreach ($r in $mask) {",
  "  $x=[int][Math]::Round($r.X-$b.X); $y=[int][Math]::Round($r.Y-$b.Y);",
  "  $w=[int][Math]::Round($r.Width); $h=[int][Math]::Round($r.Height);",
  "  if ($w -le 0 -or $h -le 0) { continue };",
  // 完全在屏幕外的矩形不算：计数要能读成"真的涂黑了几处"（最小化窗口会给出 -32000 之类的坐标）。
  "  if ($x -ge $b.Width -or $y -ge $b.Height -or ($x+$w) -le 0 -or ($y+$h) -le 0) { continue };",
  "  $g.FillRectangle($brush,$x,$y,$w,$h);",
  "  $masked=$masked+1;",
  "}",
  "$brush.Dispose();",
  `${progressMarker({ expression: "$elements", op: "Bitmap.Save", phase: "save" })}`,
  "$bmp.Save($path,[System.Drawing.Imaging.ImageFormat]::Png);",
  "$g.Dispose(); $bmp.Dispose();",
  "Write-Output ('ok masked={0}' -f $masked);",
].join("\n");

/** 前台窗口背后的应用（键盘输入的去处）。 */
export const DESCRIBE_APP_FOREGROUND_SCRIPT = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  "public class QuinForeground{",
  '  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();',
  '  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "$h=[QuinForeground]::GetForegroundWindow();",
  "$pid=0; [void][QuinForeground]::GetWindowThreadProcessId($h,[ref]$pid);",
  "if ($pid -eq 0) { Write-Output ''; exit 0 }",
  "$p=Get-Process -Id $pid -ErrorAction SilentlyContinue;",
  "if ($null -eq $p) { Write-Output ''; exit 0 }",
  "('{0}`t{1}`t{2}' -f $p.Id, $p.ProcessName, $p.Path)",
].join("\n");

/** 坐标下的窗口背后的应用（点击落在哪就授权哪个应用）。 */
export const DESCRIBE_APP_AT_POINT_SCRIPT = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  "public class QuinPoint{",
  "  [StructLayout(LayoutKind.Sequential)] public struct POINT{public int X;public int Y;}",
  '  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);',
  '  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint flags);',
  '  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "$pt=New-Object 'QuinPoint+POINT'; $pt.X=[int]$quinArg0; $pt.Y=[int]$quinArg1;",
  "$h=[QuinPoint]::WindowFromPoint($pt);",
  // GA_ROOT=2：从子控件上溯到顶层窗口，否则拿到的常是控件自己的进程（托盘图标之类）。
  "$root=[QuinPoint]::GetAncestor($h,2); if ($root -ne [IntPtr]::Zero) { $h=$root }",
  "$pid=0; [void][QuinPoint]::GetWindowThreadProcessId($h,[ref]$pid);",
  "if ($pid -eq 0) { Write-Output ''; exit 0 }",
  "$p=Get-Process -Id $pid -ErrorAction SilentlyContinue;",
  "if ($null -eq $p) { Write-Output ''; exit 0 }",
  "('{0}`t{1}`t{2}' -f $p.Id, $p.ProcessName, $p.Path)",
].join("\n");

export const READ_CLIPBOARD_SCRIPT = [
  "Add-Type -AssemblyName System.Windows.Forms;",
  "$t=[System.Windows.Forms.Clipboard]::GetText();",
  "Write-Output $t;",
].join("\n");

export const WRITE_CLIPBOARD_SCRIPT = [
  "Add-Type -AssemblyName System.Windows.Forms;",
  // `SetText` 在 STA 线程可用；`powershell.exe -NonInteractive` 默认就是 STA。
  "[System.Windows.Forms.Clipboard]::SetText($quinArg0);",
  "Write-Output 'ok';",
].join("\n");

/** 鼠标输入用 P/Invoke `SendInput`（比 `mouse_event` 更可靠，且不受光标位置抖动影响）。 */
export const MOUSE_HELPERS = [
  "$sig=@'",
  "using System;using System.Runtime.InteropServices;",
  "public class QuinMouse{",
  // INPUT 的规范布局：type(4) + 4 字节对齐填充 + MOUSEINPUT(28→32 对齐) = 40（x64）。
  // 这里用 `Pack=0`（默认）让 CLR 自己排；**不要**手写 pad 字段——结构体大了 SendInput 会报参数错误。
  "  [StructLayout(LayoutKind.Sequential)] public struct INPUT{public uint type;public MOUSEINPUT mi;}",
  "  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT{public int dx;public int dy;public uint mouseData;public uint dwFlags;public uint time;public IntPtr extra;}",
  '  [DllImport("user32.dll")] public static extern uint SendInput(uint n, INPUT[] inputs, int size);',
  '  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);',
  "}",
  "'@;",
  "Add-Type -TypeDefinition $sig;",
  "function Quin-Move([int]$x,[int]$y){ [void][QuinMouse]::SetCursorPos($x,$y) }",
  "function Quin-Flags([uint32]$down,[uint32]$up){",
  "  $i=New-Object 'QuinMouse+INPUT'; $i.type=0; $i.mi.dwFlags=$down;",
  "  $j=New-Object 'QuinMouse+INPUT'; $j.type=0; $j.mi.dwFlags=$up;",
  "  [void][QuinMouse]::SendInput(2,@($i,$j),[System.Runtime.InteropServices.Marshal]::SizeOf($i))",
  "}",
].join("\n");

/** 鼠标事件标志（Win32）：左键按下/抬起、右键、滚轮。 */
export const MOUSE_FLAGS = {
  leftDown: "0x0002",
  leftUp: "0x0004",
  rightDown: "0x0008",
  rightUp: "0x0010",
  wheel: "0x0800",
  vWheel: "0x0801",
} as const;

export function moveScript(x: number, y: number): string {
  return [MOUSE_HELPERS, `Quin-Move ${x} ${y};`, "Write-Output 'ok';"].join("\n");
}

export function clickScript(input: {
  button: "left" | "right";
  double: boolean;
  x: number;
  y: number;
}): string {
  const down = input.button === "right" ? MOUSE_FLAGS.rightDown : MOUSE_FLAGS.leftDown;
  const up = input.button === "right" ? MOUSE_FLAGS.rightUp : MOUSE_FLAGS.leftUp;
  const clicks = input.double ? 2 : 1;
  return [
    MOUSE_HELPERS,
    `Quin-Move ${input.x} ${input.y}; Start-Sleep -Milliseconds 30;`,
    `1..${clicks} | ForEach-Object { try { Quin-Flags ${down} ${up} } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 34 }; Start-Sleep -Milliseconds 40 };`,
    "Write-Output 'ok';",
  ].join("\n");
}

export function scrollScript(x: number, y: number, amount: number): string {
  // 正数向上：Windows 的滚轮正 delta 就是向上。
  // `mouseData` 在 Win32 里是**无符号**字段装的有符号值：负数要按二进制补码写进去，
  // 直接写 `-120` 会被 PowerShell 拒（"无法将值转换成 UInt32"）。
  const delta = amount * 120;
  const encodedDelta = delta < 0 ? 4_294_967_296 + delta : delta;
  return [
    MOUSE_HELPERS,
    `Quin-Move ${x} ${y}; Start-Sleep -Milliseconds 30;`,
    `$i=New-Object 'QuinMouse+INPUT'; $i.type=0; $i.mi.dwFlags=${MOUSE_FLAGS.wheel}; $i.mi.mouseData=${encodedDelta};`,
    "try { [void][QuinMouse]::SendInput(1,@($i),[System.Runtime.InteropServices.Marshal]::SizeOf($i)); } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 34 };",
    "Write-Output 'ok';",
  ].join("\n");
}

/**
 * 键名白名单：只允许字母/数字与少量已知名字，避免把任意文本拼进 `SendKeys`
 * （它有自己的语法：`{ENTER}`、`^`、`+`、`%` 都是控制字符，放行等于让调用方拼命令）。
 *
 * 兼容 X11 风格的左右修饰键（`Control_L` / `Shift_R`）：去掉 `_l` / `_r` 后缀再判——
 * 别的模块（画板、CUA 工具）用的就是这套名字，让调用方为大小写和左右手各写一遍没有意义。
 */
export function normalizeKeyName(key: string): string {
  const lower = key.trim().toLowerCase();
  if (/^[a-z0-9]$/u.test(lower)) return lower;
  const withoutSide = lower.replace(/_(l|r)$/u, "");
  if (
    /^(control|ctrl|shift|alt|meta|win|enter|tab|escape|esc|space|backspace|delete|up|down|left|right|home|end|pageup|pagedown|f[1-9]|f1[0-2])$/u.test(
      withoutSide,
    )
  ) {
    return withoutSide;
  }
  throw new Error(`不支持的键名：${key}`);
}

export function pressKeysScript(keys: readonly string[]): string {
  // SendKeys 的修饰键写法：^ Ctrl、+ Shift、% Alt；其余原样（已在 `normalizeKeyName` 里白名单过）。
  const modifiers = { alt: "%", control: "^", ctrl: "^", meta: "", shift: "+", win: "" } as const;
  const sequence = keys
    .map((key) => {
      if (key === "enter") return "{ENTER}";
      if (key === "tab") return "{TAB}";
      if (key === "escape" || key === "esc") return "{ESC}";
      if (key === "space") return " ";
      if (key === "backspace") return "{BACKSPACE}";
      if (key === "delete") return "{DELETE}";
      if (["up", "down", "left", "right"].includes(key)) return `{${key.toUpperCase()}}`;
      if (key === "home" || key === "end" || key === "pageup" || key === "pagedown") {
        return `{${key.toUpperCase()}}`;
      }
      if (/^f([1-9]|1[0-2])$/u.test(key)) return `{${key.toUpperCase()}}`;
      if (key in modifiers) return modifiers[key as keyof typeof modifiers];
      return key;
    })
    .join("");
  return [
    "Add-Type -AssemblyName System.Windows.Forms;",
    `[System.Windows.Forms.SendKeys]::SendWait('${sequence.replace(/'/gu, "''")}');`,
    "Write-Output 'ok';",
  ].join("\n");
}

export function dragScript(input: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}): string {
  return [
    MOUSE_HELPERS,
    `Quin-Move ${input.fromX} ${input.fromY}; Start-Sleep -Milliseconds 60;`,
    `# 按下 → 分步移动（一次跳变会被很多应用当"瞬移"忽略掉拖拽） → 松开`,
    `Quin-Flags ${MOUSE_FLAGS.leftDown} 0;`,
    "1..12 | ForEach-Object {",
    `  $t=$_/12; Quin-Move ([int](${input.fromX}+(${input.toX}-${input.fromX})*$t)) ([int](${input.fromY}+(${input.toY}-${input.fromY})*$t)); Start-Sleep -Milliseconds 20`,
    "};",
    `Quin-Flags 0 ${MOUSE_FLAGS.leftUp};`,
    "Write-Output 'ok';",
  ].join("\n");
}

export const LAUNCH_SCRIPT = ["Start-Process -FilePath $quinArg0;", "Write-Output 'ok';"].join(
  "\n",
);

export const PASTE_SCRIPT = [
  "Add-Type -AssemblyName System.Windows.Forms;",
  "[System.Windows.Forms.SendKeys]::SendWait('^v');",
  "Write-Output 'ok';",
].join("\n");

/**
 * 按选择器找元素（PRD FR-7.5）——元素优先于坐标。
 *
 * 参数固定四元组（空串 = 不限）：`$quinArg0=autoId`、`$quinArg1=name`、
 * `$quinArg2=type`（ControlType 短名）、`$quinArg3=nameContains`。
 *
 * 搜索顺序是性能与命中的折中：**先在前台窗口的子树里找**（几十毫秒级），
 * 找不到再走全桌面（约 1 秒，与截图那条腿同量级）。只搜前台会让"操作后台窗口"做不到，
 * 只搜全桌面又会让每次点击都慢一拍。
 *
 * 输出一行 TSV：`name<TAB>autoId<TAB>controlType<TAB>x<TAB>y<TAB>w<TAB>h`；找不到输出空行（**不是错误**）。
 * 第一个可见且矩形非空的命中即返回——元素树里同名节点很常见，取第一个是**可预期的**规则，
 * 比"取最深的那个"更好解释。
 */
export const FIND_ELEMENT_SCRIPT = [
  "Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;",
  "$autoId=$quinArg0; $name=$quinArg1; $type=$quinArg2; $contains=$quinArg3;",
  "$trueCond=[System.Windows.Automation.Condition]::TrueCondition;",
  "function Test-QuinMatch($el) {",
  "  try { $cur=$el.Current } catch { return $false };",
  "  if ($autoId -ne '' -and $cur.AutomationId -ne $autoId) { return $false };",
  "  if ($name -ne '' -and $cur.Name.ToLower() -ne $name.ToLower()) { return $false };",
  "  if ($contains -ne '' -and -not $cur.Name.ToLower().Contains($contains.ToLower())) { return $false };",
  "  if ($type -ne '' -and $cur.ControlType.ProgrammaticName -ne ('ControlType.' + $type)) { return $false };",
  "  return $true",
  "}",
  "function Write-QuinElement($el) {",
  "  $cur=$el.Current; $r=$cur.BoundingRectangle;",
  // 分隔符必须是**双引号**格式串：单引号里 PowerShell 不解析反引号转义，输出会字面带上 `t
  // 而不是制表符，解析侧于是永远"找不到元素"（真机踩过；窗口列表那条也曾栽在这里）。
  '  Write-Output ("{0}`t{1}`t{2}`t{3}`t{4}`t{5}`t{6}" -f $cur.Name, $cur.AutomationId, $cur.ControlType.ProgrammaticName, [int][Math]::Round($r.X), [int][Math]::Round($r.Y), [int][Math]::Round($r.Width), [int][Math]::Round($r.Height));',
  "}",
  "$roots=@();",
  "try {",
  "  $walker=[System.Windows.Automation.TreeWalker]::ControlViewWalker;",
  "  $node=[System.Windows.Automation.AutomationElement]::FocusedElement;",
  "  while ($null -ne $node) {",
  "    if ($node.Current.ControlType -eq [System.Windows.Automation.ControlType]::Window) { $roots+=$node; break };",
  "    $node=$walker.GetParent($node);",
  "  }",
  "} catch {}",
  "$roots+=[System.Windows.Automation.AutomationElement]::RootElement;",
  "foreach ($root in $roots) {",
  "  try { $desc=$root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$trueCond) } catch { continue };",
  "  foreach ($el in $desc) {",
  "    if (-not (Test-QuinMatch $el)) { continue };",
  "    $r=$el.Current.BoundingRectangle;",
  "    if ($r.IsEmpty -or $r.Width -le 0 -or $r.Height -le 0) { continue };",
  "    Write-QuinElement $el;",
  "    exit 0;",
  "  }",
  "}",
  "Write-Output '';",
].join("\n");
