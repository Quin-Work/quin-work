# 找到宠物窗口可点击点并右键一次
$ErrorActionPreference = 'Stop'
$sig = @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class W3 {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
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
function Title([IntPtr]$h) { $sb = New-Object System.Text.StringBuilder 256; [void][W3]::GetWindowText($h, $sb, 256); $sb.ToString() }
$pet = [IntPtr]::Zero
foreach ($h in [W3]::All()) { if ((Title $h) -eq 'Quin Pet') { $pet = $h; break } }
if ($pet -eq [IntPtr]::Zero) { Write-Output 'NO PET'; exit 2 }
$r = New-Object W3+RECT
[void][W3]::GetWindowRect($pet, [ref]$r)
$found = $null
for ($y = $r.T + 60; $y -lt $r.B - 20 -and -not $found; $y += 30) {
  for ($x = $r.L + 40; $x -lt $r.R - 20; $x += 30) {
    [void][W3]::SetCursorPos($x, $y)
    Start-Sleep -Milliseconds 70
    $p = New-Object W3+POINT; $p.X = $x; $p.Y = $y
    if ([W3]::GetAncestor([W3]::WindowFromPoint($p), 2) -eq $pet) { $found = @($x, $y); break }
  }
}
if (-not $found) { Write-Output 'NO HIT'; exit 3 }
[void][W3]::SetCursorPos($found[0], $found[1])
Start-Sleep -Milliseconds 150
[W3]::mouse_event(0x0008, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 40
[W3]::mouse_event(0x0010, 0, 0, 0, [UIntPtr]::Zero)
Write-Output ("right-click at {0},{1}" -f $found[0], $found[1])
