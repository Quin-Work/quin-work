import { readFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { createServer, type ServerOptions } from "node:https";

/**
 * 原生 TLS 终止（PRD-Quin-Work.md FR-4.5，P0「TLS：原生证书，或声明式信任反代」）。
 *
 * 前一半（声明式信任反代）已完成；这里是后一半：让 Core 自己用证书监听，
 * 不依赖前置代理也能提供加密传输。
 *
 * 两条刻意的决定：
 *
 * ① **配置缺失时保持明文**，而不是拒绝启动。本机回环与「前面已有反代」都是合法部署，
 *    强制 TLS 会让它们全部起不来。真正需要提醒的是**对外明文监听**，那由调用方告警
 *    （见 `core.ts`），而不是用启动失败来惩罚。
 *
 * ② **半配置必须失败**：只给证书或只给私钥几乎一定是配置错误。静默忽略会让人以为
 *    已经加密，实际仍在明文传输——这是最坏的一种「看起来生效了」。
 */

export const TLS_CERTIFICATE_ENV = "QUIN_SERVER_TLS_CERT";
export const TLS_PRIVATE_KEY_ENV = "QUIN_SERVER_TLS_KEY";

export interface ServerTlsConfig {
  certificatePath: string;
  privateKeyPath: string;
  /** 已就绪的 `https.createServer` 工厂；直接交给 `serve({ createServer })`。 */
  createHttpsServer: typeof createServer;
}

/** 相对路径按进程工作目录解析；与 CLI 其他路径类选项口径一致。 */
function resolvePath(value: string): string {
  return isAbsolute(value) ? value : resolve(process.cwd(), value);
}

/**
 * 从环境变量解析 TLS 配置。
 *
 * 返回 `undefined` 表示「不启用 TLS」（两个变量都没给）。
 * 抛错表示配置有问题——**包括只给一个的半配置**。
 */
export async function resolveServerTlsConfig(
  env: Record<string, string | undefined>,
): Promise<ServerTlsConfig | undefined> {
  const certificatePath = env[TLS_CERTIFICATE_ENV]?.trim();
  const privateKeyPath = env[TLS_PRIVATE_KEY_ENV]?.trim();

  if (!certificatePath && !privateKeyPath) return undefined;
  if (!certificatePath || !privateKeyPath) {
    throw new Error(
      `TLS requires both ${TLS_CERTIFICATE_ENV} and ${TLS_PRIVATE_KEY_ENV}. ` +
        `Only ${certificatePath ? TLS_CERTIFICATE_ENV : TLS_PRIVATE_KEY_ENV} is set; ` +
        "refusing to start in plaintext while appearing configured.",
    );
  }

  const resolvedCertificate = resolvePath(certificatePath);
  const resolvedPrivateKey = resolvePath(privateKeyPath);
  // 读一次以尽早暴露「路径写错 / 权限不足 / 文件不是 PEM」——
  // 让它在启动时报错，而不是等到第一个客户端握手失败。
  const options: ServerOptions = {
    cert: await readFile(resolvedCertificate).catch((error: unknown) => {
      throw new Error(`TLS certificate could not be read: ${resolvedCertificate}`, { cause: error });
    }),
    key: await readFile(resolvedPrivateKey).catch((error: unknown) => {
      throw new Error(`TLS private key could not be read: ${resolvedPrivateKey}`, { cause: error });
    }),
  };

  return {
    certificatePath: resolvedCertificate,
    privateKeyPath: resolvedPrivateKey,
    // `@hono/node-server` 的 `createServer` 位置是 http / https / http2 三种重载的联合，
    // 而我们要固定用 https。这里是**真实的类型系统边界**（同一个位置承载不同协议的选项类型），
    // 所以显式断言一次，而不是把整条链路的类型都放宽。
    createHttpsServer: ((serverOptions: object, requestListener?: unknown) =>
      createServer(
        { ...options, ...serverOptions },
        requestListener as never,
      )) as unknown as typeof createServer,
  };
}
