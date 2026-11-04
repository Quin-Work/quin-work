# 打开菜单后长时间观察前台窗口与菜单可见性（40 秒，100ms 采样）
$ErrorActionPreference = 'Stop'
$sig = @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class W6 {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
  public static List<IntPtr> All() { var list = new List<IntPtr>(); EnumWindows((h,l)=>{ list.Add(h); return true; }, IntPtr.Zero); return list; }
}
'@
Add-Type -TypeDefinition $sig
function Title([IntPtr]$h) { $sb = New-Object System.Text.StringBuilder 256; [void][W6]::GetWindowText($h, $sb, 256); $sb.ToString() }
function ClassName([IntPtr]$h) { $sb = New-Object System.Text.StringBuilder 256; [void][W6]::GetClassName($h, $sb, 256); $sb.ToString() }

# 先点桌面空白，确保菜单从隐藏态开始
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class W6M{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern void mouse_event(uint f,int dx,int dy,uint d,UIntPtr e);}'
[void][W6M]::SetCursorPos(1400, 700)
Start-Sleep -Milliseconds 150
[W6M]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 60
[W6M]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 600

& "$PSScriptRoot\.tmp-pet-click.ps1" | Out-Null
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$prev = ''
$menuHwnd = [IntPtr]::Zero
for ($i = 0; $i -lt 400; $i++) {
  Start-Sleep -Milliseconds 100
  $fg = [W6]::GetForegroundWindow()
  $fgTitle = Title $fg
  $fgClass = ClassName $fg
  $menuHwnd = [IntPtr]::Zero
  foreach ($h in [W6]::All()) { if ((Title $h) -eq 'Quin Pet Menu') { $menuHwnd = $h; break } }
  $vis = if ($menuHwnd -ne [IntPtr]::Zero) { [W6]::IsWindowVisible($menuHwnd) } else { $false }
  $key = "$vis|$fg-$fgTitle-$fgClass"
  if ($key -ne $prev) {
    Write-Output ("t={0,5}ms menuVisible={1,-5} fg={2}|{3}" -f $sw.ElapsedMilliseconds, $vis, $fgTitle, $fgClass)
    $prev = $key
  }
}
Write-Output 'DONE'
