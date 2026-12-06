// 预装工具的 Windows 入口 shim（上游 shim.c 的等价 C# 实现）。
//
// 读取与自身同名的 .shim 配置（UTF-8 JSON），按配置设置环境，启动目标，等待目标结束，
// 以目标的退出码退出。调用方参数取 GetCommandLineW 中第一个参数之后的原文，原样追加。
// 全程使用宽字符 API，不受系统代码页影响；配置解析与 C 版保持同样的严格程度
// （未知字段、重复字段、孤立代理、非法 UTF-8、尾随数据一律拒绝）。
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

internal static class Program
{
    private const int ShimFailure = 127;
    private const int MaxConfigBytes = 16 * 1024 * 1024;
    private const string ShimLabel = "quin-preinstalled-entry-shim: ";

    private const int ErrorEnvvarNotFound = 203;

    private const int JobObjectExtendedLimitInformationClass = 9;
    private const uint JobObjectLimitKillOnJobClose = 0x2000;

    private const uint ExtendedStartupInfoPresent = 0x00080000;
    private const uint CreateUnicodeEnvironment = 0x00000400;
    private const int StartfUseStdHandles = 0x00000100;

    private const int StdInputHandle = -10;
    private const int StdOutputHandle = -11;
    private const int StdErrorHandle = -12;

    private const uint GenericRead = 0x80000000;
    private const uint FileShareRead = 0x00000001;
    private const uint FileShareDelete = 0x00000004;
    private const uint OpenExisting = 3;
    private const uint FileAttributeNormal = 0x80;

    private const uint CtrlCEvent = 0;
    private const uint CtrlBreakEvent = 1;

    private static readonly IntPtr ProcThreadAttributeJobList = new IntPtr(0x0002000D);
    private static readonly Encoding StrictUtf8 = new UTF8Encoding(false, true);
    private static readonly char[] ArgumentBreaks = new char[] { ' ', '\t', '\n', '\v', '"' };

    // 控制台处理函数必须由静态字段持有，否则委托可能在回调前被回收。
    private static readonly HandlerRoutine ConsoleControlHandler = OnConsoleControl;

    private static int Main()
    {
        string path = ConfigPath();
        ShimConfig config = ParseConfig(path);
        if (GetFileAttributesW(config.Target) == InvalidFileAttributes)
            Fail("target not found: " + config.Target);
        ApplyEnvironment(config);

        StringBuilder command = new StringBuilder();
        // 目标路径不含引号，argv[0] 一律整体加引号。
        command.Append('"').Append(config.Target).Append('"');
        for (int index = 0; index < config.Args.Count; index++)
        {
            command.Append(' ');
            AppendQuotedArgument(command, config.Args[index]);
        }
        string rest = CallerArguments();
        if (rest.Length > 0)
        {
            command.Append(' ');
            command.Append(rest);
        }

        // 调用方结束 shim 时作业关闭，目标及其后代一起结束；作业句柄不可继承。
        IntPtr job = CreateJobObjectW(IntPtr.Zero, null);
        if (job == IntPtr.Zero) Fail("cannot create job object (error " + Marshal.GetLastWin32Error() + ")");
        JobObjectExtendedLimitInformation limits = new JobObjectExtendedLimitInformation();
        limits.BasicLimitInformation.LimitFlags = JobObjectLimitKillOnJobClose;
        if (!SetInformationJobObject(job, JobObjectExtendedLimitInformationClass, ref limits, (uint)Marshal.SizeOf(typeof(JobObjectExtendedLimitInformation))))
            Fail("cannot configure job object (error " + Marshal.GetLastWin32Error() + ")");

        SetConsoleCtrlHandler(ConsoleControlHandler, true);

        StartupInfoEx startup = new StartupInfoEx();
        startup.StartupInfo.cb = Marshal.SizeOf(typeof(StartupInfoEx));
        startup.StartupInfo.dwFlags = StartfUseStdHandles;
        startup.StartupInfo.hStdInput = GetStdHandle(StdInputHandle);
        startup.StartupInfo.hStdOutput = GetStdHandle(StdOutputHandle);
        startup.StartupInfo.hStdError = GetStdHandle(StdErrorHandle);

        // 目标在创建时直接入作业，它和它启动的子进程从一开始就在作业内。
        // 不采用「挂起创建 → 入作业 → 恢复」：shim 在该窗口内被结束时，目标会停在挂起状态且不在作业内。
        IntPtr attributeList = IntPtr.Zero;
        IntPtr jobReference = IntPtr.Zero;
        try
        {
            IntPtr size = IntPtr.Zero;
            InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref size);
            attributeList = Marshal.AllocHGlobal(size);
            if (!InitializeProcThreadAttributeList(attributeList, 1, 0, ref size))
                Fail("cannot allocate attribute list (error " + Marshal.GetLastWin32Error() + ")");
            jobReference = Marshal.AllocHGlobal(IntPtr.Size);
            Marshal.WriteIntPtr(jobReference, job);
            if (!UpdateProcThreadAttribute(attributeList, 0, ProcThreadAttributeJobList, jobReference,
                                           new IntPtr(IntPtr.Size), IntPtr.Zero, IntPtr.Zero))
                Fail("cannot attach job object to " + config.Target + " (error " + Marshal.GetLastWin32Error() + ")");
            startup.lpAttributeList = attributeList;

            IntPtr commandLine = Marshal.StringToHGlobalUni(command.ToString());
            ProcessInformation process;
            try
            {
                if (!CreateProcessW(null, commandLine, IntPtr.Zero, IntPtr.Zero, true,
                                    ExtendedStartupInfoPresent | CreateUnicodeEnvironment, IntPtr.Zero, IntPtr.Zero,
                                    ref startup, out process))
                    Fail("cannot start " + config.Target + " (error " + Marshal.GetLastWin32Error() + ")");
            }
            finally
            {
                Marshal.FreeHGlobal(commandLine);
            }

            CloseHandle(process.hThread);
            WaitForSingleObject(process.hProcess, Infinite);
            uint exitCode;
            if (!GetExitCodeProcess(process.hProcess, out exitCode)) exitCode = ShimFailure;
            CloseHandle(process.hProcess);

            // 目标正常结束：取消「作业关闭即结束」，保留它有意留在后台的后代进程。
            limits.BasicLimitInformation.LimitFlags = 0;
            SetInformationJobObject(job, JobObjectExtendedLimitInformationClass, ref limits, (uint)Marshal.SizeOf(typeof(JobObjectExtendedLimitInformation)));
            CloseHandle(job);
            // 直接用 ExitProcess，避免运行库改写大于 INT_MAX 的退出码（例如 NTSTATUS）。
            ExitProcess(exitCode);
            return ShimFailure;
        }
        finally
        {
            if (jobReference != IntPtr.Zero) Marshal.FreeHGlobal(jobReference);
            if (attributeList != IntPtr.Zero)
            {
                DeleteProcThreadAttributeList(attributeList);
                Marshal.FreeHGlobal(attributeList);
            }
        }
    }

    private const int Infinite = -1;
    private const int InvalidFileAttributes = -1;

    // ── 配置读取与解析 ─────────────────────────────────────────────

    private sealed class ShimConfig
    {
        public string Target;
        public readonly List<string> Args = new List<string>();
        public readonly List<EnvOperation> Env = new List<EnvOperation>();
    }

    private enum EnvAction
    {
        Set,
        Default,
        Unset,
    }

    private sealed class EnvOperation
    {
        public string Name;
        public string Value;
        public EnvAction Action;
    }

    private sealed class JsonReader
    {
        public readonly byte[] Data;
        public int At;
        public readonly int End;

        public JsonReader(byte[] data, int end)
        {
            Data = data;
            At = 0;
            End = end;
        }

        public void SkipSpace()
        {
            while (At < End && (Data[At] == ' ' || Data[At] == '\t' || Data[At] == '\r' || Data[At] == '\n')) At++;
        }

        public void Expect(byte value)
        {
            SkipSpace();
            if (At >= End || Data[At] != value) Fail("invalid config: expected '" + (char)value + "'");
            At++;
        }

        public bool Peek(byte value)
        {
            SkipSpace();
            return At < End && Data[At] == value;
        }

        // 先把字符串解码成 UTF-8 字节，再严格转换为字符串；非法 UTF-8 直接拒绝。
        public string ReadString()
        {
            Expect((byte)'"');
            MemoryStream bytes = new MemoryStream();
            for (;;)
            {
                if (At >= End) Fail("invalid config: unterminated string");
                byte value = Data[At++];
                if (value == '"') break;
                if (value < 0x20) Fail("invalid config: control character in string");
                if (value != '\\')
                {
                    bytes.WriteByte(value);
                    continue;
                }
                if (At >= End) Fail("invalid config: unterminated escape");
                value = Data[At++];
                switch ((char)value)
                {
                    case '"': bytes.WriteByte((byte)'"'); break;
                    case '\\': bytes.WriteByte((byte)'\\'); break;
                    case '/': bytes.WriteByte((byte)'/'); break;
                    case 'b': bytes.WriteByte(0x08); break;
                    case 'f': bytes.WriteByte(0x0C); break;
                    case 'n': bytes.WriteByte(0x0A); break;
                    case 'r': bytes.WriteByte(0x0D); break;
                    case 't': bytes.WriteByte(0x09); break;
                    case 'u':
                        {
                            int code = ReadHex4();
                            if (code >= 0xDC00 && code <= 0xDFFF) Fail("invalid config: lone surrogate");
                            if (code >= 0xD800 && code <= 0xDBFF)
                            {
                                if (End - At < 2 || Data[At] != '\\' || Data[At + 1] != 'u')
                                    Fail("invalid config: lone surrogate");
                                At += 2;
                                int low = ReadHex4();
                                if (low < 0xDC00 || low > 0xDFFF) Fail("invalid config: lone surrogate");
                                code = 0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00);
                            }
                            if (code == 0) Fail("invalid config: NUL in string");
                            if (code < 0x80)
                            {
                                bytes.WriteByte((byte)code);
                            }
                            else if (code < 0x800)
                            {
                                bytes.WriteByte((byte)(0xC0 | (code >> 6)));
                                bytes.WriteByte((byte)(0x80 | (code & 0x3F)));
                            }
                            else if (code < 0x10000)
                            {
                                bytes.WriteByte((byte)(0xE0 | (code >> 12)));
                                bytes.WriteByte((byte)(0x80 | ((code >> 6) & 0x3F)));
                                bytes.WriteByte((byte)(0x80 | (code & 0x3F)));
                            }
                            else
                            {
                                bytes.WriteByte((byte)(0xF0 | (code >> 18)));
                                bytes.WriteByte((byte)(0x80 | ((code >> 12) & 0x3F)));
                                bytes.WriteByte((byte)(0x80 | ((code >> 6) & 0x3F)));
                                bytes.WriteByte((byte)(0x80 | (code & 0x3F)));
                            }
                            break;
                        }
                    default: Fail("invalid config: unknown escape");
                        break;
                }
            }
            byte[] raw = bytes.ToArray();
            if (raw.Length == 0) return string.Empty;
            try
            {
                return StrictUtf8.GetString(raw);
            }
            catch (DecoderFallbackException)
            {
                Fail("invalid config: string is not UTF-8");
                return null;
            }
        }

        public int ReadInteger()
        {
            int value = 0;
            SkipSpace();
            if (At >= End || Data[At] < '0' || Data[At] > '9') Fail("invalid config: expected integer");
            while (At < End && Data[At] >= '0' && Data[At] <= '9')
            {
                if (value > 100000) Fail("invalid config: integer too large");
                value = value * 10 + (Data[At++] - '0');
            }
            return value;
        }

        public int ReadArray(Action<JsonReader> item)
        {
            int count = 0;
            Expect((byte)'[');
            if (Peek((byte)']'))
            {
                At++;
                return 0;
            }
            for (;;)
            {
                item(this);
                count++;
                if (Peek((byte)','))
                {
                    At++;
                    continue;
                }
                Expect((byte)']');
                return count;
            }
        }

        private int ReadHex4()
        {
            int value = 0;
            if (End - At < 4) Fail("invalid config: short \\u escape");
            for (int index = 0; index < 4; index++)
            {
                byte digit = Data[At++];
                value <<= 4;
                if (digit >= '0' && digit <= '9') value |= digit - '0';
                else if (digit >= 'a' && digit <= 'f') value |= digit - 'a' + 10;
                else if (digit >= 'A' && digit <= 'F') value |= digit - 'A' + 10;
                else Fail("invalid config: bad \\u escape");
            }
            return value;
        }
    }

    private static ShimConfig ParseConfig(string path)
    {
        byte[] data = ReadConfigFile(path);
        int start = 0;
        if (data.Length >= 3 && data[0] == 0xEF && data[1] == 0xBB && data[2] == 0xBF) start = 3;
        JsonReader reader = new JsonReader(data, data.Length);
        reader.At = start;
        ShimConfig config = new ShimConfig();
        int version = -1;
        bool haveArgs = false;
        bool haveEnv = false;

        reader.Expect((byte)'{');
        for (;;)
        {
            string key = reader.ReadString();
            reader.Expect((byte)':');
            if (key == "schemaVersion" && version < 0)
            {
                version = reader.ReadInteger();
            }
            else if (key == "target" && config.Target == null)
            {
                config.Target = reader.ReadString();
            }
            else if (key == "args" && !haveArgs)
            {
                reader.ReadArray(delegate(JsonReader item) { config.Args.Add(item.ReadString()); });
                haveArgs = true;
            }
            else if (key == "env" && !haveEnv)
            {
                reader.ReadArray(delegate(JsonReader item) { config.Env.Add(ReadEnv(item)); });
                haveEnv = true;
            }
            else
            {
                Fail("invalid config: unexpected field " + key);
            }
            if (reader.Peek((byte)','))
            {
                reader.At++;
                continue;
            }
            reader.Expect((byte)'}');
            break;
        }
        reader.SkipSpace();
        if (reader.At != reader.End) Fail("invalid config: trailing data");
        if (version != 1) Fail("unsupported config schemaVersion in " + path);
        if (config.Target == null || !haveArgs || !haveEnv)
            Fail("invalid config: target, args and env are required");
        return config;
    }

    private static EnvOperation ReadEnv(JsonReader reader)
    {
        EnvOperation operation = new EnvOperation();
        operation.Action = EnvAction.Set;
        string action = null;
        reader.Expect((byte)'{');
        for (;;)
        {
            string key = reader.ReadString();
            reader.Expect((byte)':');
            if (key == "name" && operation.Name == null) operation.Name = reader.ReadString();
            else if (key == "action" && action == null) action = reader.ReadString();
            else if (key == "value" && operation.Value == null) operation.Value = reader.ReadString();
            else Fail("invalid config: unexpected env field " + key);
            if (reader.Peek((byte)','))
            {
                reader.At++;
                continue;
            }
            reader.Expect((byte)'}');
            break;
        }
        if (operation.Name == null || operation.Name.Length == 0 || operation.Name.IndexOf('=') >= 0)
            Fail("invalid config: bad env name");
        if (action == null) Fail("invalid config: env action missing");
        if (action == "set") operation.Action = EnvAction.Set;
        else if (action == "default") operation.Action = EnvAction.Default;
        else if (action == "unset") operation.Action = EnvAction.Unset;
        else Fail("invalid config: unknown env action " + action);
        if ((operation.Action == EnvAction.Unset) != (operation.Value == null))
            Fail("invalid config: env value does not match action for " + operation.Name);
        return operation;
    }

    private static byte[] ReadConfigFile(string path)
    {
        IntPtr file = CreateFileW(path, GenericRead, FileShareRead | FileShareDelete, IntPtr.Zero,
                                  OpenExisting, FileAttributeNormal, IntPtr.Zero);
        if (file == InvalidHandleValue)
            Fail("cannot open config " + path + " (error " + Marshal.GetLastWin32Error() + ")");
        try
        {
            long length;
            if (!GetFileSizeEx(file, out length) || length > MaxConfigBytes || length < 0)
                Fail("invalid config size: " + path);
            byte[] data = new byte[length];
            if (data.Length == 0) return data;
            uint read;
            // 配置上限 16 MiB，单次 ReadFile 即可读完；不足即视为读取失败。
            if (!ReadFile(file, data, (uint)data.Length, out read, IntPtr.Zero) || read != (uint)data.Length)
                Fail("cannot read config " + path + " (error " + Marshal.GetLastWin32Error() + ")");
            return data;
        }
        finally
        {
            CloseHandle(file);
        }
    }

    // ── 环境与命令行 ───────────────────────────────────────────────

    private static void ApplyEnvironment(ShimConfig config)
    {
        for (int index = 0; index < config.Env.Count; index++)
        {
            EnvOperation operation = config.Env[index];
            if (operation.Action == EnvAction.Unset)
            {
                SetEnvironmentVariableW(operation.Name, null);
                continue;
            }
            if (operation.Action == EnvAction.Default)
            {
                // 与 POSIX 入口的 ${NAME+x} 一致：变量存在（即使为空）就不覆盖。
                uint needed = GetEnvironmentVariableW(operation.Name, IntPtr.Zero, 0);
                if (needed != 0 || Marshal.GetLastWin32Error() != ErrorEnvvarNotFound) continue;
            }
            if (!SetEnvironmentVariableW(operation.Name, operation.Value))
                Fail("cannot set environment " + operation.Name + " (error " + Marshal.GetLastWin32Error() + ")");
        }
    }

    // 按 CommandLineToArgvW 的规则加引号：引号前的反斜杠加倍，引号本身转义。
    private static void AppendQuotedArgument(StringBuilder buffer, string argument)
    {
        if (argument.Length > 0 && argument.IndexOfAny(ArgumentBreaks) < 0)
        {
            buffer.Append(argument);
            return;
        }
        buffer.Append('"');
        int at = 0;
        for (;;)
        {
            int backslashes = 0;
            while (at < argument.Length && argument[at] == '\\')
            {
                at++;
                backslashes++;
            }
            if (at >= argument.Length)
            {
                buffer.Append('\\', backslashes * 2);
                break;
            }
            if (argument[at] == '"') buffer.Append('\\', backslashes * 2 + 1);
            else buffer.Append('\\', backslashes);
            buffer.Append(argument[at]);
            at++;
        }
        buffer.Append('"');
    }

    // 跳过 GetCommandLineW 中的程序名，规则与 C 运行库解析 argv[0] 相同。
    private static string CallerArguments()
    {
        string commandLine = Marshal.PtrToStringUni(GetCommandLineW());
        if (commandLine == null) return string.Empty;
        int at = 0;
        if (at < commandLine.Length && commandLine[at] == '"')
        {
            at++;
            while (at < commandLine.Length && commandLine[at] != '"') at++;
            if (at < commandLine.Length && commandLine[at] == '"') at++;
        }
        else
        {
            while (at < commandLine.Length && commandLine[at] != ' ' && commandLine[at] != '\t') at++;
        }
        while (at < commandLine.Length && (commandLine[at] == ' ' || commandLine[at] == '\t')) at++;
        return commandLine.Substring(at);
    }

    private static string ConfigPath()
    {
        string path = GetModulePath();
        int separator = path.LastIndexOf('\\');
        int extension = path.LastIndexOf('.');
        int stem = (extension >= 0 && (separator < 0 || extension > separator)) ? extension : path.Length;
        return path.Substring(0, stem) + ".shim";
    }

    private static string GetModulePath()
    {
        int capacity = 260;
        for (;;)
        {
            StringBuilder buffer = new StringBuilder(capacity);
            int length = GetModuleFileNameW(IntPtr.Zero, buffer, capacity);
            if (length == 0) Fail("cannot read own path (error " + Marshal.GetLastWin32Error() + ")");
            if (length < capacity) return buffer.ToString();
            capacity *= 2;
        }
    }

    // ── 输出与失败 ─────────────────────────────────────────────────

    // 目标已经在同一控制台收到中断；shim 只需继续等待目标退出。
    private static bool OnConsoleControl(uint controlType)
    {
        return controlType == CtrlCEvent || controlType == CtrlBreakEvent;
    }

    private static void Fail(string message)
    {
        WriteError(ShimLabel + message + "\r\n");
        ExitProcess(ShimFailure);
    }

    private static void WriteError(string text)
    {
        IntPtr handle = GetStdHandle(StdErrorHandle);
        if (handle == IntPtr.Zero || handle == InvalidHandleValue) return;
        uint mode;
        if (GetConsoleMode(handle, out mode))
        {
            uint written;
            WriteConsoleW(handle, text, (uint)text.Length, out written, IntPtr.Zero);
            return;
        }
        byte[] bytes = Encoding.UTF8.GetBytes(text);
        uint wrote;
        WriteFile(handle, bytes, (uint)bytes.Length, out wrote, IntPtr.Zero);
    }

    // ── Win32 ─────────────────────────────────────────────────────

    private static readonly IntPtr InvalidHandleValue = new IntPtr(-1);

    private delegate bool HandlerRoutine(uint controlType);

    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfo
    {
        public int cb;
        public IntPtr lpReserved;
        public IntPtr lpDesktop;
        public IntPtr lpTitle;
        public int dwX;
        public int dwY;
        public int dwXSize;
        public int dwYSize;
        public int dwXCountChars;
        public int dwYCountChars;
        public int dwFillAttribute;
        public int dwFlags;
        public short wShowWindow;
        public short cbReserved2;
        public IntPtr lpReserved2;
        public IntPtr hStdInput;
        public IntPtr hStdOutput;
        public IntPtr hStdError;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfoEx
    {
        public StartupInfo StartupInfo;
        public IntPtr lpAttributeList;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInformation
    {
        public IntPtr hProcess;
        public IntPtr hThread;
        public int dwProcessId;
        public int dwThreadId;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct JobObjectBasicLimitInformation
    {
        public long PerProcessUserTimeLimit;
        public long PerJobUserTimeLimit;
        public uint LimitFlags;
        public UIntPtr MinimumWorkingSetSize;
        public UIntPtr MaximumWorkingSetSize;
        public uint ActiveProcessLimit;
        public UIntPtr Affinity;
        public uint PriorityClass;
        public uint SchedulingClass;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct IoCounters
    {
        public ulong ReadOperationCount;
        public ulong WriteOperationCount;
        public ulong OtherOperationCount;
        public ulong ReadTransferCount;
        public ulong WriteTransferCount;
        public ulong OtherTransferCount;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct JobObjectExtendedLimitInformation
    {
        public JobObjectBasicLimitInformation BasicLimitInformation;
        public IoCounters IoInfo;
        public UIntPtr ProcessMemoryLimit;
        public UIntPtr JobMemoryLimit;
        public UIntPtr PeakProcessMemoryUsed;
        public UIntPtr PeakJobMemoryUsed;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr GetStdHandle(int handle);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetConsoleMode(IntPtr handle, out uint mode);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool WriteConsoleW(IntPtr handle, string text, uint length, out uint written, IntPtr reserved);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool WriteFile(IntPtr handle, byte[] buffer, uint length, out uint written, IntPtr overlapped);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr GetCommandLineW();

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern int GetModuleFileNameW(IntPtr module, StringBuilder buffer, int size);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr CreateFileW(string path, uint desiredAccess, uint shareMode, IntPtr security,
                                             uint disposition, uint flags, IntPtr template);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetFileSizeEx(IntPtr file, out long size);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool ReadFile(IntPtr file, byte[] buffer, uint length, out uint read, IntPtr overlapped);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr handle);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool SetEnvironmentVariableW(string name, string value);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern uint GetEnvironmentVariableW(string name, IntPtr value, uint size);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern int GetFileAttributesW(string path);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr CreateJobObjectW(IntPtr security, string name);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetInformationJobObject(IntPtr job, int informationClass,
                                                       ref JobObjectExtendedLimitInformation information, uint length);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool InitializeProcThreadAttributeList(IntPtr attributeList, int count, int flags, ref IntPtr size);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool UpdateProcThreadAttribute(IntPtr attributeList, uint flags, IntPtr attribute,
                                                         IntPtr value, IntPtr size, IntPtr previous, IntPtr returnSize);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool DeleteProcThreadAttributeList(IntPtr attributeList);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CreateProcessW(string applicationName, IntPtr commandLine, IntPtr processAttributes,
                                              IntPtr threadAttributes, bool inheritHandles, uint creationFlags,
                                              IntPtr environment, IntPtr currentDirectory,
                                              ref StartupInfoEx startup, out ProcessInformation process);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint WaitForSingleObject(IntPtr handle, int milliseconds);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetExitCodeProcess(IntPtr process, out uint exitCode);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetConsoleCtrlHandler(HandlerRoutine handler, bool add);

    [DllImport("kernel32.dll")]
    private static extern void ExitProcess(uint exitCode);
}
