/**
 * 低完整性令牌的绑定（PRD-Luan-Work.md FR-6.2）。
 *
 * `OpenProcessToken` → `DuplicateTokenEx` → `SetTokenInformation(TokenIntegrityLevel = Low)`：
 * 拿到一个"标注为低完整性"的主令牌，用它创建出来的进程受 Windows 强制完整性控制（MIC）约束，
 * **写不了中完整性对象**（用户文件、工作区之外）——这就是沙箱的边界来源。
 *
 * **字段顺序 = 内存布局**：`SID_AND_ATTRIBUTES` / `TOKEN_MANDATORY_LABEL` 必须按 Win32 头文件顺序
 * 声明。按字母序会得到错误的布局，调用会"成功返回 false"且不报错（本仓库踩过两次）。
 */

import type { KoffiModule } from "./koffi-availability.js";
import { lowIntegrityTypes } from "./windows-low-integrity-types.js";
import { bindWin32, type Win32Binding } from "./win32-binding.js";

const TOKEN_ALL_ACCESS = 0x000f_01ff;
const TOKEN_INTEGRITY_LEVEL = 25;
const SE_GROUP_INTEGRITY = 0x0000_0020;
const SECURITY_IMPERSONATION = 2;
const TOKEN_PRIMARY = 1;
const LOW_INTEGRITY_SID = "S-1-16-4096";
/** 低完整性 SID 只有 12 字节；`sizeof(struct) + 16` 是宽裕上界（长度随级别变化）。 */
const MANDATORY_LABEL_SLACK_BYTES = 16;

export interface LowIntegrityTokenApi {
  closeHandle(handle: unknown): void;
  /** 失败返回 `undefined`（调用方据此拒绝执行，不做静默降级）。 */
  createLowIntegrityToken(): unknown | undefined;
}

export function bindLowIntegrityTokenApi(): Win32Binding<LowIntegrityTokenApi> {
  return bindWin32("令牌", createTokenApi);
}

function createTokenApi(koffi: KoffiModule): LowIntegrityTokenApi {
  const advapi = koffi.load("advapi32.dll");
  const kernel32 = koffi.load("kernel32.dll");
  // 句柄类型必须与进程模块**共用同一个对象**，否则 koffi 按名义类型拒绝（见类型声明模块注释）。
  const types = lowIntegrityTypes(koffi);
  const handle = types.handle;
  const handleOut = koffi.out(koffi.pointer(handle));

  const getCurrentProcess = kernel32.func("__stdcall", "GetCurrentProcess", handle, []);
  const closeHandle = kernel32.func("__stdcall", "CloseHandle", "bool", [handle]);
  const openProcessToken = advapi.func("__stdcall", "OpenProcessToken", "bool", [
    handle,
    "uint32",
    handleOut,
  ]);
  const duplicateTokenEx = advapi.func("__stdcall", "DuplicateTokenEx", "bool", [
    handle,
    "uint32",
    "void *",
    "int",
    "int",
    handleOut,
  ]);
  const convertStringSidToSidW = advapi.func("__stdcall", "ConvertStringSidToSidW", "bool", [
    "str16",
    koffi.out(koffi.pointer("void *")),
  ]);
  const setTokenInformation = advapi.func("__stdcall", "SetTokenInformation", "bool", [
    handle,
    "int",
    koffi.pointer(types.mandatoryLabel.type),
    "uint32",
  ]);

  return {
    closeHandle: (value) => {
      closeHandle(value);
    },
    createLowIntegrityToken() {
      const processToken: unknown[] = [null];
      if (!openProcessToken(getCurrentProcess(), TOKEN_ALL_ACCESS, processToken)) return undefined;
      const duplicated: unknown[] = [null];
      if (
        !duplicateTokenEx(
          processToken[0],
          TOKEN_ALL_ACCESS,
          null,
          SECURITY_IMPERSONATION,
          TOKEN_PRIMARY,
          duplicated,
        )
      ) {
        closeHandle(processToken[0]);
        return undefined;
      }
      const lowSid: unknown[] = [null];
      if (!convertStringSidToSidW(LOW_INTEGRITY_SID, lowSid)) {
        closeHandle(processToken[0]);
        closeHandle(duplicated[0]);
        return undefined;
      }
      const ok = setTokenInformation(
        duplicated[0],
        TOKEN_INTEGRITY_LEVEL,
        { Label: { Attributes: SE_GROUP_INTEGRITY, Sid: lowSid[0] } },
        types.mandatoryLabel.bytes + MANDATORY_LABEL_SLACK_BYTES,
      );
      closeHandle(processToken[0]);
      if (!ok) {
        closeHandle(duplicated[0]);
        return undefined;
      }
      return duplicated[0];
    },
  };
}
