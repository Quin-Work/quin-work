# 桌宠右键菜单失焦诊断：模拟右键后采样前台窗口与菜单窗口可见性
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

$sig = @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class W {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
  public static List<IntPtr> All() {
    var list = new List<IntPtr>();
    EnumWindows((h,l)=>{ list.Add(h); return true; }, IntPtr.Zero);
    return list;
  }
}
'@
Add-Type -TypeDefinition $sig

function Info([IntPtr]$h) {
  $sb = New-Object System.Text.StringBuilder 256
  [void][W]::GetWindowText($h, $sb, 256)
  $cn = New-Object System.Text.StringBuilder 256
  [void][W]::GetClassName($h, $cn, 256)
  $pid0 = 0
  [void][W]::GetWindowThreadProcessId($h, [ref]$pid0)
  $r = New-Object W+RECT
  [void][W]::GetWindowRect($h, [ref]$r)
  [pscustomobject]@{
    Hwnd = $h; Title = $sb.ToString(); Class = $cn.ToString(); Pid = $pid0
    Visible = [W]::IsWindowVisible($h); L = $r.L; T = $r.T; Rr = $r.R; B = $r.B
  }
}

$all = [W]::All() | ForEach-Object { Info $_ }
$electronPids = ($all | Where-Object { $_.Title -eq 'Quin Pet' -or $_.Title -eq 'Quin Pet Menu' -or $_.Title -eq 'Quin Work' } | Select-Object -ExpandProperty Pid -Unique)
$mine = $all | Where-Object { $electronPids -contains $_.Pid }
$mine | Format-Table -AutoSize | Out-String -Width 200 | Write-Output

$pet = $mine | Where-Object { $_.Title -eq 'Quin Pet' } | Select-Object -First 1
if (-not $pet) { Write-Output 'NO PET WINDOW'; exit 2 }
$cx = [int](($pet.L + $pet.Rr) / 2)
$cy = [int](($pet.T + $pet.B) / 2)
Write-Output "PET center cursor target: $cx,$cy"

# 先移动光标到宠物中心，等待热区轮询解除穿透
[void][W]::SetCursorPos($cx, $cy)
Start-Sleep -Milliseconds 300

# 右键按下+抬起（右键抬起触发渲染层 contextmenu）
[W]::mouse_event(0x0008, 0, 0, 0, [UIntPtr]::Zero) # RIGHTDOWN
Start-Sleep -Milliseconds 40
[W]::mouse_event(0x0010, 0, 0, 0, [UIntPtr]::Zero) # RIGHTUP

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$prevFg = [IntPtr]::Zero
$prevVis = $null
for ($i = 0; $i -lt 70; $i++) {
  Start-Sleep -Milliseconds 50
  $fg = [W]::GetForegroundWindow()
  $fgInfo = Info $fg
  $menu = [W]::All() | ForEach-Object { Info $_ } | Where-Object { $_.Title -eq 'Quin Pet Menu' } | Select-Object -First 1
  $vis = if ($menu) { $menu.Visible } else { $false }
  $dump = if ($menu) { "rect=$($menu.L),$($menu.T),$($menu.Rr),$($menu.B)" } else { 'none' }
  $fgKey = "$($fgInfo.Title)|$($fgInfo.Class)|$($fgInfo.Hwnd)"
  if ($fgKey -ne $prevFg -or $vis -ne $prevVis) {
    Write-Output ("t={0,4}ms menuVisible={1,-5} menu={2,-38} fg={3}|{4}|{5}" -f $sw.ElapsedMilliseconds, $vis, $dump, $fgInfo.Title, $fgInfo.Class, $fgInfo.Hwnd)
    $prevFg = $fgKey; $prevVis = $vis
  }
}
Write-Output 'DONE'
