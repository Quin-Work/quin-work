/**
 * 凭据加密器契约。
 *
 * 只描述"怎么加解密一段凭据值"，不描述密钥放在哪、也不描述持久化容器 ——
 * 那两件事分别由各宿主的 provider 实现与调用方既有的凭据 Store 负责。
 *
 * 方法允许同步返回，是为了让 Quin 现有的同步 provider（`@quin/services` 的
 * `createCredentialCipherProvider`）不必包一层 Promise 就能直接当实现用；
 * 经凭据桥委托给 Main 的实现在这里就是真正的异步。
 */
export interface CredentialCipher {
  encrypt(value: string): string | Promise<string>;
  decrypt(value: string): string | Promise<string>;
  /**
   * 该值是否仍是旧格式、需要在下一次整组写入时被重新加密。
   * 可选：不知道格式边界的实现可以不提供，调用方就跳过迁移判定。
   */
  needsMigration?(value: string): boolean;
}

/**
 * 系统安全存储不可用（不是密文损坏）。
 *
 * 修复原因：把"系统库锁定/缺失"和"密文坏掉"混成同一个错误，会让既有的 OAuth 恢复逻辑
 * 误判为登录失效并删掉凭据。两者的处置完全不同 —— 前者要用户解锁后重试，后者才需要重登。
 */
export const CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE =
  "CREDENTIAL_SECURE_STORAGE_UNAVAILABLE" as const;
