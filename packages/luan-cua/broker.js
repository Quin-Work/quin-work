import { randomUUID } from "node:crypto";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const BROKER_SOCKET_ENV = "LUAN_CUA_PERMISSION_BROKER_SOCKET";
export const BROKER_UNAVAILABLE_ENV = "LUAN_CUA_PERMISSION_BROKER_UNAVAILABLE";

export class BrokerError extends Error {
  constructor(message, options = {}) {
    super(message ?? "Computer Use broker is unavailable.");
    this.name = "BrokerError";
    this.code = options.code ?? "unavailable";
    if (options.details !== undefined) this.details = options.details;
  }
}

export class CuaHelperError extends Error {
  constructor(message, options = {}) {
    super(message ?? "Computer Use Helper is unavailable.");
    this.name = "CuaHelperError";
    this.code = options.code ?? "helper_unavailable";
  }
}

export function isCuaHelperError(value) {
  return value instanceof CuaHelperError;
}

const brokerErrorFactory = (code) => (message, details) =>
  new BrokerError(message ?? code, { code, details });

export const notAuthorized = brokerErrorFactory("not_authorized");
export const notSelectable = brokerErrorFactory("not_selectable");
export const notSettable = brokerErrorFactory("not_settable");
export const elementUnavailable = brokerErrorFactory("element_unavailable");
export const actionUnavailable = brokerErrorFactory("action_unavailable");
export const foregroundRequired = brokerErrorFactory("foreground_required");

/**
 * Helper 的**线协议方法表**（与宿主侧的 `windowsCuaHelperServer` 同一份清单）。
 *
 * 为什么两边各写一份而不是共享常量：客户端（agent 侧插件）与 Helper（宿主 fork 的子进程）
 * 属于不同打包单元，共享模块会把宿主侧的 Node 依赖拖进插件。这里用同一份名字 + 用例来守一致。
 */
export const BROKER_METHODS = [
  "health",
  "list_windows",
  "screenshot",
  "get_app_state",
  "read_clipboard",
  "write_clipboard",
  "move_mouse",
  "click",
  "scroll",
  "type",
  "press_keys",
  "drag",
  "launch_app",
];

/** 只读方法：只看一眼，不改系统状态（上层可据此免确认）。 */
export const BROKER_READ_ONLY_METHODS = [
  "health",
  "list_windows",
  "screenshot",
  "get_app_state",
  "read_clipboard",
];

const DEFAULT_CALL_TIMEOUT_MS = 30_000;

/**
 * 调一次 Helper 方法：连命名管道 → 发一行 JSON → 读一行 JSON。
 *
 * 三条刻意的取舍：
 * - **一句请求一个连接**：Computer Use 的调用是零星的动作（看一眼、点一下），长连接会把
 *   "谁还连着"变成需要管理的东西；单次连接也让超时与取消变得平凡；
 * - **`ok:false` 一律抛 `BrokerError`**：调用方（工具层）靠异常决定"这次没成功"，
 *   返回 undefined 会让它以为点过了；
 * - **超时必断**：Helper 卡住时不能把 agent 也挂住（默认 30 秒）。
 */
export async function callBrokerMethod(args) {
  const { socketPath, method, params } = args;
  if (typeof socketPath !== "string" || socketPath.trim() === "") {
    throw new BrokerError("Computer Use Helper 的 socket 路径为空。", { code: "unavailable" });
  }
  if (!isBrokerMethod(method)) {
    throw new BrokerError(`未知的 Computer Use 方法：${String(method)}`, {
      code: "unknown_method",
    });
  }
  const timeoutMs =
    typeof args.timeoutMs === "number" && args.timeoutMs > 0
      ? args.timeoutMs
      : DEFAULT_CALL_TIMEOUT_MS;
  const line = `${JSON.stringify({ method, params: params ?? {} })}\n`;

  return await new Promise((resolve, reject) => {
    const socket = connect(socketPath);
    let buffer = "";
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      reject(error);
    };
    const timer = setTimeout(() => {
      fail(
        new BrokerError(`Computer Use 调用超时（${timeoutMs}ms）：${method}`, { code: "timeout" }),
      );
    }, timeoutMs);
    timer.unref?.();

    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(line));
    socket.on("data", (chunk) => {
      buffer += chunk;
      const index = buffer.indexOf("\n");
      if (index === -1) return;
      const responseLine = buffer.slice(0, index);
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      let response;
      try {
        response = JSON.parse(responseLine);
      } catch (error) {
        reject(
          new BrokerError(`Computer Use 响应不是合法 JSON：${String(error)}`, {
            code: "bad_response",
          }),
        );
        return;
      }
      if (response?.ok === true) {
        resolve(response.result);
        return;
      }
      const message = response?.error?.message ?? "Computer Use 调用失败";
      reject(
        new BrokerError(message, {
          code: response?.error?.code ?? "failed",
          details: response?.error,
        }),
      );
    });
    socket.on("error", (error) =>
      fail(
        new BrokerError(`连不上 Computer Use Helper：${error.message}`, { code: "unavailable" }),
      ),
    );
  });
}

/** 健康探测：轮询到 Helper 应答 `health` 为止（宿主用它判定"起来了没有"）。 */
export async function probeHelperHealth(socketPath, options = {}) {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const pollIntervalMs = options.pollIntervalMs ?? 200;
  const perTryTimeoutMs = options.perTryTimeoutMs ?? 1_500;
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const health = await callBrokerMethod({
        method: "health",
        socketPath,
        timeoutMs: perTryTimeoutMs,
      });
      const pid = typeof health?.pid === "number" ? health.pid : null;
      return { bundleId: null, pid };
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }
  }
  // 探测失败返回"没有 pid"，而不是抛：宿主据此判定 Helper 未就绪（它有自己的超时与恢复逻辑）。
  if (lastError !== undefined && !(lastError instanceof BrokerError)) throw lastError;
  return { bundleId: null, pid: null };
}

export function mintBrokerSocketPath(options = {}) {
  const dir = typeof options.dir === "string" ? options.dir : tmpdir();
  return join(dir, `luan-cua-broker-${randomUUID()}.sock`);
}

export function resolveBrokerSocketPath(options = {}) {
  const env = options.env ?? process.env;
  const fromEnv = env[BROKER_SOCKET_ENV];
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv;
  return mintBrokerSocketPath(options);
}

/** 请求行 → 请求对象；不是合法请求（空行/坏 JSON/缺 method）返回 undefined。 */
export function parseRequestLine(line) {
  const trimmed = typeof line === "string" ? line.trim() : "";
  if (trimmed === "") return undefined;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== "object") return undefined;
  if (typeof parsed.method !== "string" || parsed.method === "") return undefined;
  return {
    ...(typeof parsed.id === "string" ? { id: parsed.id } : {}),
    method: parsed.method,
    ...(parsed.params && typeof parsed.params === "object" ? { params: parsed.params } : {}),
  };
}

export function okResponse(result) {
  return { ok: true, result };
}

export function errorResponse(message, options = {}) {
  return {
    ok: false,
    error: { message, ...(options.code ? { code: options.code } : {}) },
  };
}

export function errorResponseFromException(error) {
  return errorResponse(error instanceof Error ? error.message : String(error));
}

export function serializeResponse(response) {
  return `${JSON.stringify(response)}\n`;
}

export async function dispatchRequest(_backend, _request) {
  throw new CuaHelperError("Computer Use is not available in this build.");
}

export async function handleRequestLine(_backend, _line) {
  throw new CuaHelperError("Computer Use is not available in this build.");
}

export function isBrokerMethod(method) {
  return typeof method === "string" && BROKER_METHODS.includes(method);
}

export function isReadOnlyBrokerMethod(method) {
  return typeof method === "string" && BROKER_READ_ONLY_METHODS.includes(method);
}
