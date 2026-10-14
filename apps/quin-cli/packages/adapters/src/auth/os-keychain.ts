// OS 钥匙串（PRD-Quin-Work.md FR-6.13）
// ============================================================
// 现状（NOTICE.md 自认）：凭据加密用的是**可推导的密钥**——`quin-credential-fallback:<平台>:<home>:<用户名>`，
// 也就是说，能读到那个文件的人也能算出密钥。"加密"在那里只是混淆。
//
// 所以这一层的目标是**把密钥本身交给操作系统保管**：Windows Credential Manager / macOS Keychain /
// Linux Secret Service。文件里仍旧是密文，但密钥不再是任何人都能算出来的字符串。
//
// 三条设计取舍：
// 1. **只用平台自带的机制**，不引入依赖：Windows 走 koffi 调 advapi32（仓库已有 koffi FFI 桥），
//    macOS / Linux 走系统 CLI（`security` / `secret-tool`）。没有可用机制时如实返回 `none`。
// 2. **不假装成功**：`backend: "none"` 是合法结果，调用方据此决定回退并**告知用户**——
//    这正是 PRD 那句"失败时回退加密文件并明确告知"。
// 3. **命令与解析可注入**（`run`）：macOS/Linux 两条路径在 Windows 上跑不了，
//    但它们拼出来的命令与解析逻辑必须能被单测覆盖——否则那两个后端等于没写。

import { spawnSync } from "node:child_process";
import { loadKoffiSync } from "../sandbox/koffi-availability.js";

export type OsKeychainBackend =
  | "windows-credential-manager"
  | "macos-keychain"
  | "linux-secret-service"
  | "none";

export interface OsKeychain {
  readonly backend: OsKeychainBackend;
  delete(account: string): boolean;
  get(account: string): string | null;
  /** 给 doctor / 日志：这个后端是什么、局限在哪。 */
  readonly note: string;
  set(account: string, secret: string): boolean;
}

/** 命令执行结果（注入点：让 macOS/Linux 的命令拼装与解析在任意平台上可测）。 */
export interface KeychainCommandResult {
  status: number | null;
  stderr: string;
  stdout: string;
}

export type KeychainCommandRunner = (
  command: string,
  args: readonly string[],
) => KeychainCommandResult;

const DEFAULT_RUNNER: KeychainCommandRunner = (command, args) => {
  const result = spawnSync(command, [...args], { encoding: "utf8", windowsHide: true });
  return {
    status: result.status,
    stderr: result.stderr ?? "",
    stdout: result.stdout ?? "",
  };
};

export interface OsKeychainOptions {
  platform?: NodeJS.Platform;
  /** 钥匙串里的服务名（Windows 上的 TargetName 前缀 / macOS 的 -s / Linux 的 service）。 */
  serviceName?: string;
  run?: KeychainCommandRunner;
}

/** 默认服务名：出现在系统钥匙串的条目名里，用户能在系统界面里认出是谁存的。 */
export const QUIN_KEYCHAIN_SERVICE = "com.quinwork.credentials";

export function createOsKeychain(options: OsKeychainOptions = {}): OsKeychain {
  const platform = options.platform ?? process.platform;
  const service = options.serviceName ?? QUIN_KEYCHAIN_SERVICE;
  const run = options.run ?? DEFAULT_RUNNER;

  if (platform === "win32") return createWindowsKeychain(service);
  if (platform === "darwin") return createMacKeychain(service, run);
  if (platform === "linux") return createLinuxKeychain(service, run);
  return {
    backend: "none",
    delete: () => false,
    get: () => null,
    note: `当前平台（${platform}）没有实现钥匙串后端，凭据会退回文件加密。`,
    set: () => false,
  };
}

// ------------------------------------------------------------
// Windows：Credential Manager（advapi32，经 koffi）
// ------------------------------------------------------------

const CRED_TYPE_GENERIC = 1;
const CRED_PERSIST_LOCAL_MACHINE = 2;

interface CredentialApi {
  delete(target: string): boolean;
  read(target: string): string | null;
  write(target: string, secret: string): boolean;
}

function createWindowsKeychain(service: string): OsKeychain {
  let api: CredentialApi | undefined;
  let loadFailed = false;
  const apiOf = (): CredentialApi | undefined => {
    if (api || loadFailed) return api;
    try {
      api = loadCredentialApi();
    } catch {
      // koffi 不可用（打包形态 / 缺运行库）或 advapi32 加载失败：如实退回 none。
      loadFailed = true;
    }
    return api;
  };

  return {
    backend: "windows-credential-manager",
    delete(account) {
      return apiOf()?.delete(targetOf(service, account)) ?? false;
    },
    get(account) {
      return apiOf()?.read(targetOf(service, account)) ?? null;
    },
    get note() {
      return apiOf()
        ? "凭据交给 Windows Credential Manager 保管（文件里只剩密文）。"
        : "koffi 或 advapi32 不可用：退回文件加密（密钥可推导，等同混淆）。";
    },
    set(account, secret) {
      return apiOf()?.write(targetOf(service, account), secret) ?? false;
    },
  };
}

function targetOf(service: string, account: string): string {
  return `${service}/${account}`;
}

/**
 * 用 koffi 绑 advapi32 的三个函数。**同步**是刻意的：钥匙串读写发生在凭据加载/保存这类
 * 已经在同步路径上的地方（`createQuinCredentialCipher` 是同步的），异步会把整条链路染成异步。
 */
function loadCredentialApi(): CredentialApi {
  // 必须经 `loadKoffiSync`：本文件是 ESM，直接写 `require` 在 ESM 下不存在，
  // 而打包成 CJS 时 `import.meta.url` 又不可用——两种形态都得能加载（那个函数处理了这一点）。
  const koffi = loadKoffiSync();
  if (!koffi) throw new Error("koffi unavailable");
  const advapi = koffi.load("advapi32.dll");
  const fileTime = koffi.struct("FILETIME", {
    dwLowDateTime: "uint32",
    dwHighDateTime: "uint32",
  });
  // **字段顺序就是内存布局**，必须与 Win32 的 CREDENTIALW 一致（按字母序声明会得到错误的
  // 布局，CredWriteW 会静默失败——实测踩到过，被"koffi 可用就必须写成功"那条用例逮住）。
  const credential = koffi.struct("CREDENTIALW", {
    Flags: "uint32",
    Type: "uint32",
    TargetName: "str16",
    Comment: "str16",
    LastWritten: fileTime,
    CredentialBlobSize: "uint32",
    CredentialBlob: koffi.pointer("uint8"),
    Persist: "uint32",
    AttributeCount: "uint32",
    Attributes: "void *",
    TargetAlias: "str16",
    UserName: "str16",
  });
  const credWriteW = advapi.func("__stdcall", "CredWriteW", "bool", [
    koffi.pointer(credential),
    "uint32",
  ]);
  const credReadW = advapi.func("__stdcall", "CredReadW", "bool", [
    "str16",
    "uint32",
    "uint32",
    koffi.out(koffi.pointer("void *")),
  ]);
  const credDeleteW = advapi.func("__stdcall", "CredDeleteW", "bool", [
    "str16",
    "uint32",
    "uint32",
  ]);
  const credFree = advapi.func("__stdcall", "CredFree", "void", ["void *"]);

  return {
    delete(target) {
      return Boolean(credDeleteW(target, CRED_TYPE_GENERIC, 0));
    },
    read(target) {
      const out: unknown[] = [null];
      if (!credReadW(target, CRED_TYPE_GENERIC, 0, out)) return null;
      const pointer = out[0];
      if (!pointer) return null;
      try {
        const decoded = koffi.decode(pointer, credential) as {
          CredentialBlob: unknown;
          CredentialBlobSize: number;
        };
        const size = Number(decoded.CredentialBlobSize);
        if (!Number.isFinite(size) || size <= 0) return null;
        const bytes = koffi.decode(
          decoded.CredentialBlob,
          koffi.array("uint8", size),
        ) as number[];
        return Buffer.from(bytes).toString("utf8");
      } finally {
        credFree(pointer);
      }
    },
    write(target, secret) {
      const blob = Buffer.from(secret, "utf8");
      return Boolean(
        credWriteW(
          {
            AttributeCount: 0,
            Attributes: null,
            Comment: "Quin Work credential",
            CredentialBlob: blob,
            CredentialBlobSize: blob.length,
            Flags: 0,
            LastWritten: { dwHighDateTime: 0, dwLowDateTime: 0 },
            Persist: CRED_PERSIST_LOCAL_MACHINE,
            TargetAlias: null,
            TargetName: target,
            Type: CRED_TYPE_GENERIC,
            UserName: "quin",
          },
          0,
        ),
      );
    },
  };
}

// ------------------------------------------------------------
// macOS：security CLI
// ------------------------------------------------------------

function createMacKeychain(service: string, run: KeychainCommandRunner): OsKeychain {
  const base = ["-a", service, "-s", service];
  return {
    backend: "macos-keychain",
    delete() {
      // `delete-generic-password` 在条目不存在时也是非零退出，所以返 **true 表示"删干净了"**
      // 会让"本来就没有"被当成失败；这里按"命令跑通或条目不存在"都算成功。
      const result = run("security", ["delete-generic-password", ...base]);
      return result.status === 0 || /could not be found/i.test(result.stderr);
    },
    get() {
      const result = run("security", ["find-generic-password", "-w", ...base]);
      if (result.status !== 0) return null;
      const value = result.stdout.trim();
      return value.length > 0 ? value : null;
    },
    note: "凭据交给 macOS Keychain 保管；首次使用可能弹出系统授权提示。",
    set(_account, secret) {
      // `-U` 表示已存在则更新，避免"第二次保存失败"。
      return run("security", ["add-generic-password", "-U", "-w", secret, ...base]).status === 0;
    },
  };
}

// ------------------------------------------------------------
// Linux：Secret Service（secret-tool CLI）
// ------------------------------------------------------------

function createLinuxKeychain(service: string, run: KeychainCommandRunner): OsKeychain {
  const listable = (): boolean => run("secret-tool", ["--version"]).status === 0;
  let available: boolean | undefined;
  const isAvailable = (): boolean => {
    available ??= listable();
    return available;
  };
  return {
    backend: "linux-secret-service",
    delete() {
      if (!isAvailable()) return false;
      return run("secret-tool", ["clear", "service", service]).status === 0;
    },
    get() {
      if (!isAvailable()) return null;
      const result = run("secret-tool", ["lookup", "service", service]);
      if (result.status !== 0) return null;
      const value = result.stdout.trim();
      return value.length > 0 ? value : null;
    },
    get note() {
      return isAvailable()
        ? "凭据交给 Secret Service（GNOME Keyring / KWallet 等）保管。"
        : "未找到 secret-tool：退回文件加密（密钥可推导，等同混淆）。安装 libsecret 后可用。";
    },
    set(_account, secret) {
      if (!isAvailable()) return false;
      const result = spawnSync(
        "secret-tool",
        ["store", "--label", "Quin Work credential", "service", service],
        { encoding: "utf8", input: secret, windowsHide: true },
      );
      return result.status === 0;
    },
  };
}
