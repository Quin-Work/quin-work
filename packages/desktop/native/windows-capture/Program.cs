// Windows 截图采集 / 窗口边界 / 滚轮注入 helper（GDI 采集 + SendInput）。
// 协议：
//   quin-capture foreground                 → {"ok":true,"x":..,"y":..,"width":..,"height":..}
//   quin-capture capture --x X --y Y --w W --h H --out file.png → {"ok":true,"path":"..."}
//   quin-capture scroll --dy N             → {"ok":true}
// 说明：主进程当前默认走 Electron desktopCapturer + 明确能力提示；此处提供原生降级路径，
// 不与上游 GPL 代码/资源共用，全部为本仓库独立实现。
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;

internal static class Program
{
    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);

    [DllImport("user32.dll")]
    private static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

    [StructLayout(LayoutKind.Sequential)]
    private struct RECT { public int Left, Top, Right, Bottom; }

    [StructLayout(LayoutKind.Sequential)]
    private struct MOUSEINPUT
    {
        public int dx, dy;
        public uint mouseData, dwFlags, time;
        public IntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct INPUT
    {
        public uint type;
        public MOUSEINPUT mi;
        public long padding;
    }

    private const int DWMWA_EXTENDED_FRAME_BOUNDS = 9;
    private const uint INPUT_MOUSE = 0;
    private const uint MOUSEEVENTF_WHEEL = 0x0800;

    private static void Out(object payload)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        Console.WriteLine(JsonSerializer.Serialize(payload));
    }

    private static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0) { Out(new { ok = false, error = "usage" }); return 1; }
            switch (args[0])
            {
                case "foreground":
                {
                    var hwnd = GetForegroundWindow();
                    if (hwnd == IntPtr.Zero) { Out(new { ok = false, error = "no foreground window" }); return 1; }
                    if (DwmGetWindowAttribute(hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, out var r, Marshal.SizeOf<RECT>()) != 0)
                    {
                        GetWindowRect(hwnd, out r);
                    }
                    Out(new { ok = true, x = r.Left, y = r.Top, width = r.Right - r.Left, height = r.Bottom - r.Top });
                    return 0;
                }
                case "capture":
                {
                    int x = 0, y = 0, w = 0, h = 0; string outPath = "";
                    for (var i = 1; i < args.Length - 1; i++)
                    {
                        switch (args[i])
                        {
                            case "--x": int.TryParse(args[++i], out x); break;
                            case "--y": int.TryParse(args[++i], out y); break;
                            case "--w": int.TryParse(args[++i], out w); break;
                            case "--h": int.TryParse(args[++i], out h); break;
                            case "--out": outPath = args[++i]; break;
                        }
                    }
                    if (w <= 0 || h <= 0 || string.IsNullOrWhiteSpace(outPath)) { Out(new { ok = false, error = "invalid region" }); return 1; }
                    using var bitmap = new Bitmap(w, h, PixelFormat.Format32bppArgb);
                    using (var graphics = Graphics.FromImage(bitmap))
                    {
                        graphics.CopyFromScreen(x, y, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy);
                    }
                    bitmap.Save(outPath, ImageFormat.Png);
                    Out(new { ok = true, path = outPath });
                    return 0;
                }
                case "scroll":
                {
                    int dy = 0;
                    for (var i = 1; i < args.Length - 1; i++)
                    {
                        if (args[i] == "--dy") int.TryParse(args[++i], out dy);
                    }
                    var input = new INPUT
                    {
                        type = INPUT_MOUSE,
                        mi = new MOUSEINPUT { mouseData = unchecked((uint)(dy * 120)), dwFlags = MOUSEEVENTF_WHEEL },
                    };
                    SendInput(1, new[] { input }, Marshal.SizeOf<INPUT>());
                    Out(new { ok = true });
                    return 0;
                }
                default:
                    Out(new { ok = false, error = "unknown command" });
                    return 1;
            }
        }
        catch (Exception error)
        {
            Out(new { ok = false, error = error.Message });
            return 1;
        }
    }
}
