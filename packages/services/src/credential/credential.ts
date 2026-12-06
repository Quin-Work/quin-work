import { ServiceChannels } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 凭据管理服务
 *
 * 提供 key-value 形式的凭据读写。
 * 实现端（host process）负责加密存储细节，
 * 消费端（renderer）只通过 RPC 调用，不感知存储位置。
 */
export interface ICredentialService {
  load(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  /**
   * 加密密钥来自哪里（FR-6.13）。诊断与日志据此判断"桌面侧真的把 safeStorage 密钥接上了吗"
   * ——`derived-fallback` 说明仍在用可推导的密钥。
   *
   * `delegated`：本进程不持有密钥，实际加解密已委托给凭据 owner（Desktop Main）。
   * 这时本进程无法也不应推断 owner 用的来源，如实标注比猜一个更有用。
   *
   * `os-keychain`：默认实现已改用系统凭据加密器，主密钥由系统钥匙串托管
   * （`enc:v2:os:`）；钥匙串不可用时它会回退到显式配置或私有文件，此时仍如实报这个来源。
   *
   * 可选：旧实现/测试替身没有它也成立。
   */
  readonly keySource?: "env-secret" | "derived-fallback" | "delegated" | "os-keychain";
}

export const ICredentialService = createServiceDescriptor<ICredentialService>(
  ServiceChannels.Credential,
);
