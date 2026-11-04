# 探测宠物窗口实际可点击区域，再右键并采样菜单可见性/前台窗口
$ErrorActionPreference = 'Stop'
$sig = @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class W2 {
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
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint flags);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
  public static List<IntPtr> All() { var list = new List<IntPtr>(); EnumWindows((h,l)=>{ list.Add(h); return true; }, IntPtr.Zero); return list; }
}
'@
Add-Type -TypeDefinition $sig

function Title([IntPtr]$h) { $sb = New-Object System.Text.StringBuilder 256; [void][W2]::GetWindowText($h, $sb, 256); $sb.ToString() }
function Class([IntPtr]$h) { $sb = New-Object System.Text.StringBuilder 256; [void][W2]::GetClassName($h, $sb, 256); $sb.ToString() }
function Rect([IntPtr]$h) { $r = New-Object W2+RECT; [void][W2]::GetWindowRect($h, [ref]$r); $r }

$pet = [IntPtr]::Zero
foreach ($h in [W2]::All()) { if ((Title $h) -eq 'Quin Pet') { $pet = $h; break } }
if ($pet -eq [IntPtr]::Zero) { Write-Output 'NO PET'; exit 2 }
$pr = Rect $pet
Write-Output ("pet hwnd={0} rect={1},{2},{3},{4}" -f $pet, $pr.L, $pr.T, $pr.R, $pr.B)

# 在窗口内按 20px 网格探测：移动光标后等 80ms 让热区轮询解除穿透，再看 WindowFromPoint
$hits = @()
for ($y = $pr.T + 20; $y -lt $pr.B - 10; $y += 20) {
  for ($x = $pr.L + 20; $x -lt $pr.R - 10; $x += 20) {
    [void][W2]::SetCursorPos($x, $y)
    Start-Sleep -Milliseconds 80
    $p = New-Object W2+POINT
    $p.X = $x; $p.Y = $y
    $h = [W2]::WindowFromPoint($p)
    $root = [W2]::GetAncestor($h, 2)
    if ($root -eq $pet) { $hits += ,@($x, $y) }
  }
}
Write-Output ("hit points: {0}; sample: {1}" -f $hits.Count, (($hits | Select-Object -First 6 | ForEach-Object { "$($_[0]),$($_[1])" }) -join ' '))
if ($hits.Count -eq 0) { Write-Output 'NO CLICKABLE POINT ON PET'; exit 3 }
$target = $hits[[int]($hits.Count / 2)]
$tx = $target[0]; $ty = $target[1]
Write-Output "click target: $tx,$ty"
[void][W2]::SetCursorPos($tx, $ty)
Start-Sleep -Milliseconds 200
[W2]::mouse_event(0x0008, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 40
[W2]::mouse_event(0x0010, 0, 0, 0, [UIntPtr]::Zero)

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$prev = ''
for ($i = 0; $i -lt 80; $i++) {
  Start-Sleep -Milliseconds 50
  $fg = [W2]::GetForegroundWindow()
  $menu = [IntPtr]::Zero
  foreach ($h in [W2]::All()) { if ((Title $h) -eq 'Quin Pet Menu') { $menu = $h; break } }
  $vis = if ($menu -ne [IntPtr]::Zero) { [W2]::IsWindowVisible($menu) } else { $false }
  $key = "$vis|$fg"
  if ($key -ne $prev) {
    Write-Output ("t={0,4}ms menuVisible={1,-5} fg={2}|{3}|{4}" -f $sw.ElapsedMilliseconds, $vis, (Title $fg), (Class $fg), $fg)
    $prev = $key
  }
}
Write-Output 'DONE'
