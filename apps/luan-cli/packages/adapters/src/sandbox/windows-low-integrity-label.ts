/**
 * 目录"低完整性标签"的绑定（PRD-Luan-Work.md FR-6.2）。
 *
 * `ConvertStringSecurityDescriptorToSecurityDescriptorW("S:(ML;;NW;;;LW)")` → `GetSecurityDescriptorSacl`
 * → `SetNamedSecurityInfoW(..., LABEL_SECURITY_INFORMATION, ...)`：给一个目录打上**低完整性标签**，
 * 此后低 IL 进程（也就是沙箱进程）可以写它。
 *
 * **必须写下来的取舍**：打了低标签的目录，**机器上任何低 IL 进程都能写**（低 IL 浏览器、其它低 IL
 * 沙箱）。所以调用方只应把这个标签打在**沙箱工作副本**上，不要打在用户工作区本体上——那是
 * `locateSandboxRoot` 的责任，不在这一层替调用方决定。
 *
 * 本模块不需要命名结构体类型（只用内置 `void *`/`int`/`uint32` 与不具名指针），因此不会与其它
 * koffi 使用者发生类型名冲突。
 */

import type { KoffiModule } from "./koffi-availability.js";
import { bindWin32, type Win32Binding } from "./win32-binding.js";

/** `S:(ML;;NW;;;LW)` = 标签 Low 且不允许更低完整性写入；`LW` 即 `S-1-16-4096`。 */
const LOW_INTEGRITY_SDDL = "S:(ML;;NW;;;LW)";
const SE_FILE_OBJECT = 1;
const LABEL_SECURITY_INFORMATION = 0x0000_0010;
const SDDL_REVISION_1 = 1;
const ERROR_SUCCESS = 0;

export interface LowIntegrityLabelApi {
  /** 给目录打低完整性标签；返回是否成功。 */
  labelDirectoryLow(path: string): boolean;
}

export function bindLowIntegrityLabelApi(): Win32Binding<LowIntegrityLabelApi> {
  return bindWin32("目录标签", createLabelApi);
}

function createLabelApi(koffi: KoffiModule): LowIntegrityLabelApi {
  const advapi = koffi.load("advapi32.dll");
  const convertSddlToSecurityDescriptor = advapi.func(
    "__stdcall",
    "ConvertStringSecurityDescriptorToSecurityDescriptorW",
    "bool",
    ["str16", "uint32", koffi.out(koffi.pointer("void *")), koffi.out(koffi.pointer("uint32"))],
  );
  const getSecurityDescriptorSacl = advapi.func("__stdcall", "GetSecurityDescriptorSacl", "bool", [
    "void *",
    koffi.out(koffi.pointer("int")),
    koffi.out(koffi.pointer("void *")),
    koffi.out(koffi.pointer("int")),
  ]);
  const setNamedSecurityInfoW = advapi.func("__stdcall", "SetNamedSecurityInfoW", "uint32", [
    "str16",
    "int",
    "uint32",
    "void *",
    "void *",
    "void *",
    "void *",
  ]);

  return {
    labelDirectoryLow(path) {
      const descriptor: unknown[] = [null];
      const size: number[] = [0];
      if (!convertSddlToSecurityDescriptor(LOW_INTEGRITY_SDDL, SDDL_REVISION_1, descriptor, size)) {
        return false;
      }
      const present: number[] = [0];
      const defaulted: number[] = [0];
      const sacl: unknown[] = [null];
      if (!getSecurityDescriptorSacl(descriptor[0], present, sacl, defaulted)) return false;
      const code = setNamedSecurityInfoW(
        path,
        SE_FILE_OBJECT,
        LABEL_SECURITY_INFORMATION,
        null,
        null,
        null,
        sacl[0],
      );
      return code === ERROR_SUCCESS;
    },
  };
}
