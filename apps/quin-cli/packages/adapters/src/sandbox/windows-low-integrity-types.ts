/**
 * 低完整性沙箱的**共享 koffi 类型声明**（PRD-Quin-Work.md FR-6.2）。
 *
 * 为什么单独一个文件、且必须只声明一次：koffi 有两条硬约束——
 *
 * 1. **命名类型是进程级全局**，同名重复声明会抛 `Duplicate type name`（本机实测）；
 * 2. **指针类型是名义的（nominal）**：拿 `QUIN_TOKEN_HANDLE` 的值去填声明为 `QUIN_PROCESS_HANDLE`
 *    的参数，koffi 会直接抛 `Unexpected … value, expected …`（本机实测）。
 *
 * 所以句柄（令牌/进程/线程）必须是**同一个类型对象**在令牌模块与进程模块之间传递。这个文件就是
 * 那个唯一声明点，其余绑定模块通过 `lowIntegrityTypes()` 取用。
 *
 * **字段顺序 = 内存布局**：所有结构体必须按 Win32 头文件顺序声明。按字母序会得到错误的布局，
 * 调用会"成功返回 false"且不报错——本仓库已在 `CREDENTIALW`、`STARTUPINFOW` 上踩过两次。
 */

import type * as Koffi from "koffi";
import type { KoffiModule } from "./koffi-availability.js";

export interface JobLimitsValues {
  BasicLimitInformation: {
    PerProcessUserTimeLimit: number;
    PerJobUserTimeLimit: number;
    LimitFlags: number;
    MinimumWorkingSetSize: number;
    MaximumWorkingSetSize: number;
    ActiveProcessLimit: number;
    Affinity: number;
    PriorityClass: number;
    SchedulingClass: number;
  };
  IoInfo: {
    ReadOperationCount: number;
    WriteOperationCount: number;
    OtherOperationCount: number;
    ReadTransferCount: number;
    WriteTransferCount: number;
    OtherTransferCount: number;
  };
  ProcessMemoryLimit: number;
  JobMemoryLimit: number;
  PeakProcessMemoryUsed: number;
  PeakJobMemoryUsed: number;
}

const JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x0000_2000;

export interface LowIntegrityTypes {
  /** `QUIN_HANDLE`：令牌/进程/线程句柄的**唯一**类型对象。 */
  readonly handle: Koffi.IKoffiCType;
  readonly jobExtendedLimits: { readonly bytes: number; readonly type: Koffi.IKoffiCType };
  readonly jobLimits: () => JobLimitsValues;
  readonly mandatoryLabel: { readonly bytes: number; readonly type: Koffi.IKoffiCType };
  readonly processInformation: { readonly bytes: number; readonly type: Koffi.IKoffiCType };
  readonly securityAttributes: { readonly bytes: number; readonly type: Koffi.IKoffiCType };
  readonly startupInfo: { readonly bytes: number; readonly type: Koffi.IKoffiCType };
}

let cached: LowIntegrityTypes | undefined;

export function lowIntegrityTypes(koffi: KoffiModule): LowIntegrityTypes {
  cached ??= declareTypes(koffi);
  return cached;
}

function declareTypes(koffi: KoffiModule): LowIntegrityTypes {
  const handle = koffi.pointer("QUIN_HANDLE", koffi.opaque());
  const sidAndAttributes = koffi.struct("QUIN_SID_AND_ATTRIBUTES", {
    Sid: "void *",
    Attributes: "uint32",
  });
  const mandatoryLabelType = koffi.struct("QUIN_TOKEN_MANDATORY_LABEL", {
    Label: sidAndAttributes,
  });
  const startupInfoType = koffi.struct("QUIN_STARTUPINFOW", {
    cb: "uint32",
    lpReserved: "str16",
    lpDesktop: "str16",
    lpTitle: "str16",
    dwX: "uint32",
    dwY: "uint32",
    dwXSize: "uint32",
    dwYSize: "uint32",
    dwXCountChars: "uint32",
    dwYCountChars: "uint32",
    dwFillAttribute: "uint32",
    dwFlags: "uint32",
    wShowWindow: "uint16",
    cbReserved2: "uint16",
    lpReserved2: "void *",
    hStdInput: handle,
    hStdOutput: handle,
    hStdError: handle,
  });
  const processInformationType = koffi.struct("QUIN_PROCESS_INFORMATION", {
    hProcess: handle,
    hThread: handle,
    dwProcessId: "uint32",
    dwThreadId: "uint32",
  });
  const securityAttributesType = koffi.struct("QUIN_SECURITY_ATTRIBUTES", {
    nLength: "uint32",
    lpSecurityDescriptor: "void *",
    bInheritHandle: "int",
  });
  const basicLimitInformation = koffi.struct("QUIN_JOB_BASIC_LIMIT_INFORMATION", {
    PerProcessUserTimeLimit: "int64",
    PerJobUserTimeLimit: "int64",
    LimitFlags: "uint32",
    MinimumWorkingSetSize: "size_t",
    MaximumWorkingSetSize: "size_t",
    ActiveProcessLimit: "uint32",
    Affinity: "uintptr_t",
    PriorityClass: "uint32",
    SchedulingClass: "uint32",
  });
  const ioCounters = koffi.struct("QUIN_IO_COUNTERS", {
    ReadOperationCount: "uint64",
    WriteOperationCount: "uint64",
    OtherOperationCount: "uint64",
    ReadTransferCount: "uint64",
    WriteTransferCount: "uint64",
    OtherTransferCount: "uint64",
  });
  const jobExtendedLimitsType = koffi.struct("QUIN_JOB_EXTENDED_LIMIT_INFORMATION", {
    BasicLimitInformation: basicLimitInformation,
    IoInfo: ioCounters,
    ProcessMemoryLimit: "size_t",
    JobMemoryLimit: "size_t",
    PeakProcessMemoryUsed: "size_t",
    PeakJobMemoryUsed: "size_t",
  });

  return {
    handle,
    jobExtendedLimits: {
      bytes: koffi.sizeof(jobExtendedLimitsType),
      type: jobExtendedLimitsType,
    },
    // KILL_ON_JOB_CLOSE：Job 句柄一关，成员进程全被终止（取消/收尾都靠它兜底）。
    jobLimits: () => ({
      BasicLimitInformation: {
        PerProcessUserTimeLimit: 0,
        PerJobUserTimeLimit: 0,
        LimitFlags: JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
        MinimumWorkingSetSize: 0,
        MaximumWorkingSetSize: 0,
        ActiveProcessLimit: 0,
        Affinity: 0,
        PriorityClass: 0,
        SchedulingClass: 0,
      },
      IoInfo: {
        ReadOperationCount: 0,
        WriteOperationCount: 0,
        OtherOperationCount: 0,
        ReadTransferCount: 0,
        WriteTransferCount: 0,
        OtherTransferCount: 0,
      },
      ProcessMemoryLimit: 0,
      JobMemoryLimit: 0,
      PeakProcessMemoryUsed: 0,
      PeakJobMemoryUsed: 0,
    }),
    mandatoryLabel: {
      bytes: koffi.sizeof(mandatoryLabelType),
      type: mandatoryLabelType,
    },
    processInformation: {
      bytes: koffi.sizeof(processInformationType),
      type: processInformationType,
    },
    securityAttributes: {
      bytes: koffi.sizeof(securityAttributesType),
      type: securityAttributesType,
    },
    startupInfo: {
      bytes: koffi.sizeof(startupInfoType),
      type: startupInfoType,
    },
  };
}
