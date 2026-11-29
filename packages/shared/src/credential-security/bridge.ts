import { randomUUID } from "node:crypto";
import {
  credentialCipherReplySchema,
  credentialCipherRequestSchema,
  credentialCiphertextSchema,
  credentialPlaintextSchema,
  type CredentialCipherReply,
  type CredentialCipherRequest,
} from "../validation.js";
import { CREDENTIAL_DECRYPT_ERROR_CODE, CREDENTIAL_DECRYPT_ERROR_PREFIX } from "../oauth.js";
import {
  CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
  type CredentialCipher,
} from "./contract.js";

/**
 * 凭据加密器桥（需求方一侧）。
 *
 * 只允许走已建立的私有进程通道：系统主密钥始终留在自己手上，**不进入任何消息载荷**。
 * 每一次加解密都是一次带 requestId 的请求，回复按 requestId 结束一次等待。
 *
 * 默认超时不是可选的锦上添花：凭据服务在 withFileLock 内等待解密，若对方进程消失而
 * 我们永远等待，整个凭据文件锁会被一个不再有人满足的等待项占住，之后所有凭据读写都堵死。
 * 超时与 dispose 都只结束**本次**等待，迟到的回复因 requestId 已出表而被忽略。
 */
export const CREDENTIAL_CIPHER_BRIDGE_DEFAULT_TIMEOUT_MS = 30_000;

export interface CredentialCipherBridgeOptions {
  /** 单次加解密的最长等待；<=0 表示不设超时（只给已知必有应答的同进程测试用）。 */
  timeoutMs?: number;
}

export interface CredentialCipherBridge {
  cipher: CredentialCipher;
  /** 把通道上收到的回复交给桥上；非法回复也会就地结束对应等待，不会遗留。 */
  receive(reply: unknown): void;
  /** 通道关闭/宿主退出：拒绝所有等待项，之后的请求直接失败。 */
  dispose(): void;
}

interface PendingCipherRequest {
  resolve(value: string): void;
  reject(error: Error): void;
  timer?: ReturnType<typeof setTimeout>;
}

export function createCredentialCipherBridge(
  send: (request: CredentialCipherRequest) => void,
  options: CredentialCipherBridgeOptions = {},
): CredentialCipherBridge {
  const timeoutMs = options.timeoutMs ?? CREDENTIAL_CIPHER_BRIDGE_DEFAULT_TIMEOUT_MS;
  const pending = new Map<string, PendingCipherRequest>();
  let disposed = false;

  function settle(requestId: string): PendingCipherRequest | undefined {
    const entry = pending.get(requestId);
    if (!entry) return undefined;
    pending.delete(requestId);
    if (entry.timer) clearTimeout(entry.timer);
    return entry;
  }

  // async：入参校验失败要以**被拒绝的 Promise** 形式交给调用方，
  // 不能在 `cipher.encrypt(x).catch(...)` 这种用法下同步炸掉调用栈。
  async function request(operation: "encrypt" | "decrypt", value: string): Promise<string> {
    if (disposed) return Promise.reject(bridgeClosed());
    const message = credentialCipherRequestSchema.parse({
      requestId: randomUUID(),
      operation,
      value,
    });
    return new Promise<string>((resolve, reject) => {
      const entry: PendingCipherRequest = { resolve, reject };
      if (timeoutMs > 0) {
        entry.timer = setTimeout(() => {
          settle(message.requestId)?.reject(unavailable());
        }, timeoutMs);
        // 超时定时器不能成为宿主退出的阻碍：凭据等待总是有别的引用在压着事件循环。
        entry.timer.unref?.();
      }
      pending.set(message.requestId, entry);
      try {
        send(message);
      } catch (error) {
        settle(message.requestId);
        reject(error instanceof Error ? error : new Error("Credential cipher bridge failed"));
      }
    });
  }

  return {
    cipher: {
      // Quin 只写入 enc:v1；其余形态（明文遗留、未知前缀）都视为需要重新加密。
      needsMigration: (value) => !value.startsWith("enc:v1:"),
      encrypt: (value) => request("encrypt", value),
      decrypt: (value) => request("decrypt", value),
    },
    receive(reply) {
      const validated = credentialCipherReplySchema.safeParse(reply);
      if (!validated.success) {
        // 修复原因：非法回复若只在外层丢弃，迁移 Promise 与凭据文件锁都无法结束。
        // 能定位到 requestId 就只结束那一个，否则整体失败 —— 两者都比无声挂起安全。
        const id =
          typeof reply === "object" && reply !== null && "requestId" in reply
            ? (reply as { requestId?: unknown }).requestId
            : undefined;
        const error = invalidPayload();
        if (typeof id === "string") {
          settle(id)?.reject(error);
        } else {
          for (const entry of pending.values()) {
            if (entry.timer) clearTimeout(entry.timer);
            entry.reject(error);
          }
          pending.clear();
        }
        return;
      }
      const parsed = validated.data;
      const entry = settle(parsed.requestId);
      if (!entry) return;
      if (parsed.result.ok) {
        entry.resolve(parsed.result.value);
        return;
      }
      entry.reject(
        Object.assign(new Error(parsed.result.error.message), { code: parsed.result.error.code }),
      );
    },
    dispose() {
      disposed = true;
      for (const entry of pending.values()) {
        if (entry.timer) clearTimeout(entry.timer);
        entry.reject(bridgeClosed());
      }
      pending.clear();
    },
  };
}

/**
 * 凭据所有者一侧：执行一次桥上请求并给出**受控**回复。
 *
 * 原生异常可能带系统细节（路径、库名、解锁框文案），一律收敛成固定分类，
 * 既不能穿过凭据桥，也不能进日志。
 */
export async function executeCredentialCipherRequest(
  cipher: CredentialCipher,
  request: CredentialCipherRequest,
): Promise<CredentialCipherReply> {
  const input = credentialCipherRequestSchema.parse(request);
  try {
    const value = await cipher[input.operation](input.value);
    // 成功回复必须能被对方收下：加密膨胀超限不能变成一次无终态的等待。
    const schema =
      input.operation === "encrypt" ? credentialCiphertextSchema : credentialPlaintextSchema;
    if (!schema.safeParse(value).success) throw invalidPayload();
    return { requestId: input.requestId, result: { ok: true, value } };
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    const decryptFailed = code === CREDENTIAL_DECRYPT_ERROR_CODE;
    const invalid = code === "CREDENTIAL_CIPHER_INVALID_PAYLOAD";
    return {
      requestId: input.requestId,
      result: {
        ok: false,
        error: {
          code:
            decryptFailed || invalid ? code : CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
          message: invalid
            ? "Invalid credential cipher payload"
            : decryptFailed
              ? `${CREDENTIAL_DECRYPT_ERROR_PREFIX}Invalid encrypted credential`
              : "System credential storage is unavailable. Unlock it and restart the application to retry.",
        },
      },
    };
  }
}

function invalidPayload(): Error {
  return Object.assign(new Error("Invalid credential cipher payload"), {
    code: "CREDENTIAL_CIPHER_INVALID_PAYLOAD",
  });
}

function bridgeClosed(): Error {
  return Object.assign(new Error("Credential cipher bridge is closed"), {
    code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
  });
}

function unavailable(): Error {
  return Object.assign(
    new Error("Credential cipher bridge timed out waiting for the credential owner"),
    { code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE },
  );
}
