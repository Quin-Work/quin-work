import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/**
 * 控制通道令牌（FR-4.12 的「可选 token」）。
 *
 * 存在理由是 Windows：unix 那一半靠 `chmod(endpoint, 0o600)` 限制 socket 访问，而
 * **命名管道不支持 chmod**（那次调用会被 `.catch` 吞掉），Windows 上只剩创建者自身的
 * 默认 DACL。令牌是那台机器上唯一由我们掌控的一层鉴权。
 *
 * **可选**：文件不存在时不启用校验，行为与从前完全一致——首次安装、或用户手工删掉
 * 文件后，CLI 仍能连上控制通道。因此这条不构成「升级后旧客户端连不上」的破坏性变更。
 *
 * 取值优先级：环境变量 > 令牌文件。环境变量是给「不想在磁盘留文件」的部署用的
 * （与 `adminCredential` 的 `LUAN_SERVER_ADMIN_CREDENTIAL` 同一套口径）。
 */

export const CONTROL_TOKEN_ENV = "LUAN_SERVER_CONTROL_TOKEN";

/** 令牌文件权限：只允许创建者读写（Windows 上无效，但语义要写清楚）。 */
const CONTROL_TOKEN_FILE_MODE = 0o600;

export async function readControlToken(params: {
  tokenFile: string;
  env?: NodeJS.ProcessEnv;
}): Promise<string | undefined> {
  const fromEnv = params.env?.[CONTROL_TOKEN_ENV]?.trim();
  if (fromEnv) return fromEnv;
  try {
    const value = (await readFile(params.tokenFile, "utf8")).trim();
    return value.length > 0 ? value : undefined;
  } catch {
    // 文件不存在 = 未启用校验；这是合法状态，不是错误。
    return undefined;
  }
}

/**
 * 读取令牌；不存在则生成并落盘（0600）。
 * 由 Supervisor 在开始服务控制通道**之前**调用，保证客户端第一次请求时文件已在。
 */
export async function ensureControlToken(params: {
  tokenFile: string;
  env?: NodeJS.ProcessEnv;
}): Promise<string | undefined> {
  const existing = await readControlToken(params);
  if (existing) return existing;
  // 环境变量优先时不必落盘：那种部署自己负责分发令牌。
  if (params.env?.[CONTROL_TOKEN_ENV]?.trim()) return existing;

  const token = randomBytes(32).toString("base64url");
  try {
    await mkdir(dirname(params.tokenFile), { recursive: true });
    await writeFile(params.tokenFile, `${token}\n`, { encoding: "utf8", mode: CONTROL_TOKEN_FILE_MODE });
    return token;
  } catch {
    // 落盘失败不阻断启动：控制通道退化为「仅靠 socket 权限」，与从前一致。
    return undefined;
  }
}

/**
 * 客户端便捷入口：解析令牌并以 `requestControl` 的 options 形式返回。
 * 未配置令牌时返回空对象——调用点无需判空，也不会改变未启用时的行为。
 */
export async function controlTokenOptions(
  layout: { controlTokenFile: string },
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ token?: string }> {
  const token = await readControlToken({ tokenFile: layout.controlTokenFile, env });
  return token === undefined ? {} : { token };
}
