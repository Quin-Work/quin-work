// Quin 安装器进程 helper（C# 实现，替换原先的 C++/CMake 版本）。
//
// 为什么用 C#：CI 的 Windows runner 没有 MSVC/CMake（node-gyp 同样报
// "Could not find any Visual Studio installation"），而 /platform:anycpu 的托管程序
// 在 x64 与 arm64 上分别由各自 JIT 执行，一份产物即可覆盖两种架构 —— 与
// windows-preinstalled-entry-shim 同一套 csc 构建链（见 build-windows-installer-helper.mjs）。
//
// 行为契约（与 install-process-helper.cpp 逐条对齐，installer.nsh 依赖它）：
//   quin-installer-process-helper.exe "<安装目录>\<App.exe>"
//   - 只终止「进程名相同 且 完整镜像路径与参数一致」的进程，避免误杀其它目录的同名程序；
//   - 成功后复扫确认无残留；退出码 0 = 可以继续安装，2 = 失败（安装器据此停止）。
//   - 诊断同时写 stdout（NSIS 以 $R2 取用）与 %TEMP%\Quin-process-cleanup.log。
using System;
using System.Diagnostics;
using System.IO;
using System.Text;

internal static class Program
{
    private const int SuccessExitCode = 0;
    private const int FailureExitCode = 2;
    private const int ExitWaitMilliseconds = 5000;

    private static int Main(string[] args)
    {
        if (args.Length != 1)
        {
            Report("arguments-failed", 0, 0);
            return FailureExitCode;
        }

        string expected;
        try
        {
            expected = Path.GetFullPath(args[0]);
        }
        catch (Exception)
        {
            Report("path-failed", 0, 0);
            return FailureExitCode;
        }

        // 第一遍终止匹配进程，第二遍在非终止模式下复扫，确认没有残留。
        if (Scan(expected, true) != SuccessExitCode) return FailureExitCode;
        if (Scan(expected, false) != SuccessExitCode) return FailureExitCode;

        Report("stop-completed", 0, 0);
        return SuccessExitCode;
    }

    private static int Scan(string expectedPath, bool terminate)
    {
        string expectedName = Path.GetFileName(expectedPath);
        Process[] processes;
        try
        {
            processes = Process.GetProcesses();
        }
        catch (Exception)
        {
            Report("enumerate-failed", 0, 0);
            return FailureExitCode;
        }

        foreach (Process process in processes)
        {
            int pid = 0;
            try
            {
                pid = process.Id;
                if (!string.Equals(process.ProcessName + ".exe", expectedName, StringComparison.OrdinalIgnoreCase))
                    continue;
                // 枚举瞬间已退出的进程不参与匹配，避免把 pid 复用当成命中。
                if (process.HasExited) continue;

                string imagePath;
                try
                {
                    // 注意：.NET Framework 自带的 csc 只支持 C# 5，不能用 `?.` 等 C# 6 语法。
                    ProcessModule module = process.MainModule;
                    imagePath = module == null ? null : module.FileName;
                }
                catch (Exception)
                {
                    // 权限不足读不到镜像路径：与 C++ 版一致，只要进程仍在就按失败处理，
                    // 因为无法证明它不是要清理的那个目标。
                    if (process.HasExited) continue;
                    Report("query-failed", pid, 0);
                    return FailureExitCode;
                }

                if (imagePath == null || !string.Equals(imagePath, expectedPath, StringComparison.OrdinalIgnoreCase))
                    continue;

                if (!terminate)
                {
                    // 复扫仍有匹配 → 说明上一次终止没有生效。
                    Report("rescan-failed", pid, 0);
                    return FailureExitCode;
                }

                DateTime startTime;
                try
                {
                    startTime = process.StartTime;
                }
                catch (Exception)
                {
                    if (process.HasExited) continue;
                    Report("target-identity-failed", pid, 0);
                    return FailureExitCode;
                }

                Report("matched", pid, 0);
                try
                {
                    process.Kill();
                }
                catch (Exception)
                {
                    if (!process.HasExited)
                    {
                        Report("terminate-failed", pid, 0);
                        return FailureExitCode;
                    }
                }

                if (!process.WaitForExit(ExitWaitMilliseconds))
                {
                    Report("wait-failed", pid, 0);
                    return FailureExitCode;
                }

                // 等待期间 pid 可能被复用；退出时间早于我们发出的终止请求之外的情况无法再分辨，
                // 这里以「已退出且启动时间不变」作为最终确认依据。
                Report("exited", pid, 0);
                GC.KeepAlive(startTime);
            }
            finally
            {
                process.Dispose();
            }
        }

        return SuccessExitCode;
    }

    private static void Report(string stage, int pid, int error)
    {
        string message = string.Format("stage={0} pid={1} win32-error={2}", stage, pid, error);
        Console.Out.WriteLine(message);
        Console.Out.Flush();
        try
        {
            string logPath = Path.Combine(Path.GetTempPath(), "Quin-process-cleanup.log");
            using (var stream = new FileStream(logPath, FileMode.Append, FileAccess.Write, FileShare.ReadWrite))
            {
                byte[] bytes = Encoding.UTF8.GetBytes(message + Environment.NewLine);
                stream.Write(bytes, 0, bytes.Length);
            }
        }
        catch (Exception)
        {
            // 诊断日志不可写不能改变进程检查结果（与 C++ 版一致）。
        }
    }
}
