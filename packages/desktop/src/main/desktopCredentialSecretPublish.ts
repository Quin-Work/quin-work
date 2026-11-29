// Electron 侧的凭据密钥接线（PRD-Quin-Work.md FR-6.13）
// ============================================================
// 逻辑（三条路径、失败回退、首次生成）在 `@quin/services` 的
// `resolveDesktopCredentialSecret` 里，那里有单测；这个文件只做两件事：
// 把 Electron 的 `safeStorage` 与真实文件 IO 交进去，并把结果写进**宿主进程的环境**。
//
// 为什么落点是环境变量而不是把密钥传成参数：宿主的凭据服务（`createCredentialService`）
// 与 agent 子进程都读 `QUIN_CREDENTIAL_SECRET`——它本来就是"用户显式提供密钥"的官方入口
// （自托管方一直这么用）。桌面侧只是把同一入口接到 safeStorage 保护的随机密钥上，
// 于是**不需要改任何构造点**，两条链路同时受益。
//
// 一个刻意的边界：**只注入给宿主进程，不注入给 spawn 出去的 agent**。agent 有自己的
// OS 钥匙串后端（CLI 侧已实现并真机验证），把桌面密钥透传下去会**覆盖**它，
// 让 agent 的凭据也跟着桌面走——那不是我们想要的所有权关系。

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { safeStorage } from "electron";
import {
  resolveDesktopCredentialSecret,
  type DesktopCredentialSecretResult,
  type SecretFileIo,
} from "@quin/services/node";

/** 只容忍"文件不存在/读不动"：别的错误交给上游（读不动就当作没有，见解析逻辑）。 */
const nodeFileIo: SecretFileIo = {
  read(path) {
    try {
      return readFileSync(path);
    } catch {
      return undefined;
    }
  },
  write(path, data) {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    // 0600：同机其他用户读不到（内容本身还有 DPAPI/Keychain 一层，这里是纵深防御）。
    // 先写临时文件再原子改名：并发的另一个进程不会读到写了一半的密钥文件。
    const temp = `${path}.tmp-${process.pid}`;
    try {
      writeFileSync(temp, data, { mode: 0o600 });
      renameSync(temp, path);
    } catch (error) {
      try {
        rmSync(temp, { force: true });
      } catch {
        // 清理失败不影响结论：临时文件不参与读取。
      }
      throw error;
    }
  },
};

let cached: DesktopCredentialSecretResult | undefined;

/**
 * 解析并**发布**桌面凭据密钥。幂等：同一进程内多次调用复用同一个结果，
 * 避免重复读写文件或重复生成（重复生成会让先前写下的密文解不开）。
 */
export function publishDesktopCredentialSecret(keyFilePath: string): DesktopCredentialSecretResult {
  cached ??= resolveDesktopCredentialSecret({
    env: process.env,
    fileIo: nodeFileIo,
    keyFilePath,
    safeStorage: safeStorage.isEncryptionAvailable() ? safeStorage : undefined,
  });
  if (cached.secret) {
    process.env["QUIN_CREDENTIAL_SECRET"] = cached.secret;
  }
  return cached;
}

/** 仅供测试/诊断：当前这一进程用的是哪种来源。 */
export function describeDesktopCredentialSecretSource(): DesktopCredentialSecretResult["source"] {
  return cached?.source ?? "unavailable";
}
