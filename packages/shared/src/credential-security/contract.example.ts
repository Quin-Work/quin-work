/**
 * credential-security 的标准调用示例。
 *
 * 任何实现（本进程自持密钥的同步 provider，或经私有通道委托给 owner 的异步桥）
 * 都必须满足同一件事：自己加密出来的值能被自己解回原文。
 * 凭据 owner 每次上线新的实现时，用这个例子做一次冒烟即可发现格式漂移。
 */
import type { CredentialCipher } from "./contract.js";

export async function credentialCipherRoundTripExample(cipher: CredentialCipher): Promise<boolean> {
  const plaintext = "example-credential-value";
  const encrypted = await cipher.encrypt(plaintext);
  // 密文绝不能等于明文：实现若退化成透传，这里会直接失败而不是悄悄落盘明文。
  if (encrypted === plaintext) return false;
  return (await cipher.decrypt(encrypted)) === plaintext;
}
