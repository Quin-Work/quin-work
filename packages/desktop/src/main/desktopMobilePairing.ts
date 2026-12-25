/* eslint-disable max-lines -- 配对服务的状态机、持久化与 Host relay 交接共享同一组模块级状态（activeRuntime / lastReadyStatus / pendingMobileRelay），拆文件会把同一个状态机撕成两半。 */
/**
 * 手机扫码配对（FR-8 移动端远控入口）。
 *
 * 桌面 main 拉起 **`@quin/server` 的 HTTP 服务**（`packages/server/dist/entry-http.js`，
 * 与 `pnpm dev:web`/发行包同一服务面：同一后端同时托管 Web 工作台与 Agent，README
 * 「Web 开发」与「Quin Work 命令行版」），带令牌认证 + 局域网监听。这里只做四件事：
 * 选空闲端口、注入环境变量启动子进程、探测就绪、把带令牌的局域网地址广播给 renderer。
 * 不在 Electron main 里自造协议端口。
 *
 * 注意：bundled agent（`glm/quin.cjs`）没有 `--web` 模式——那是 CLI 发行包
 * （bin/quin.mjs）的入口；桌面侧可复用的就是 server 包自身的发行产物。
 *
 * 状态归本模块独占：重复 start 会先停掉旧实例；「刷新二维码」= 重新生成令牌并重启，
 * 因为令牌在环境变量里，不重启就无法轮换。
 *
 * 【持久化语义】用户要求：配对服务一旦开启，除非在 UI 里点「停止」，否则必须一直
 * 存活——不随弹窗关闭、不随桌面应用重启而丢。因此这里把 `{enabled, workspacePath}`
 * 写进 userData 状态文件：应用启动时自动恢复服务；服务意外退出时自动重启一次。
 */
import { spawn, type ChildProcess } from "node:child_process";
import { logger } from "./logger.js";
import { createServer } from "node:net";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createUuid, PlatformChannels, type MobilePairingStatus } from "@quin/shared";
import { app, ipcMain } from "electron";
import {
  resolveServerAssets,
  warnIfWebStaticBuildIsStale,
} from "./desktopMobilePairingAssets.js";

type Broadcast = (payload: MobilePairingStatus) => void;
type PairingLogger = { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };

let pairingChild: ChildProcess | null = null;
let pairingStatus: MobilePairingStatus = { state: "idle" };
let stoppingIntentionally = false;
/** 意外退出自动重启的去抖：短时间内连续崩溃超过 3 次就放弃，避免崩溃循环。 */
let autoRestartTimer: NodeJS.Timeout | null = null;
let unexpectedExitStreak = 0;
/** 当前运行中的配对服务端口与令牌（轮询连接状态、切换离线模式用）。 */
let activeRuntime: { port: number; token: string } | null = null;

let pendingMobileRelay: { port: number; token: string } | null = null;

/**
 * Host 侧 relay 就绪后转交给配对服务：server 连上它，之后手机的 RPC 全部落到桌面 Host，
 * 与桌面共享同一份会话与 agent。
 *
 * Host 通常早于配对服务就绪，所以这里先记住再尝试交接；配对服务启动或重启时
 * 会再 flush 一次（见 `startPairing` 的 activeRuntime 赋值处）。
 */
export async function forwardMobileRelayToServer(payload: {
  port: number;
  token: string;
}): Promise<void> {
  pendingMobileRelay = payload;
  await flushMobileRelayToServer();
}

/** 把缓存的 relay 交给当前配对服务；服务未运行时不做事。 */
async function flushMobileRelayToServer(): Promise<void> {
  const runtime = activeRuntime;
  const relay = pendingMobileRelay;
  if (!runtime || !relay) return;
  try {
    const response = await fetch(
      `http://127.0.0.1:${runtime.port}/api/host-relay?token=${encodeURIComponent(runtime.token)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(relay),
      },
    );
    if (!response.ok) {
      logger.warn(`[mobile-pairing] host relay 接入失败: HTTP ${response.status}`);
    }
  } catch (error) {
    logger.warn(
      `[mobile-pairing] host relay 接入异常: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
let statusPollTimer: NodeJS.Timeout | null = null;
let lastReadyStatus: Extract<MobilePairingStatus, { state: "ready" }> | null = null;
let lastBroadcastRemoteKey = "";

/** 桌面主机设备标识（如 "Windows x86_64"），与官方「手机已连接」徽章同格式。 */
function resolveLocalDeviceLabel(): string {
  const platformLabel =
    process.platform === "win32"
      ? "Windows"
      : process.platform === "darwin"
        ? "macOS"
        : "Linux";
  const archLabel = process.arch === "x64" ? "x86_64" : process.arch;
  return `${platformLabel} ${archLabel}`;
}

function stopStatusPolling(): void {
  if (statusPollTimer) {
    clearInterval(statusPollTimer);
    statusPollTimer = null;
  }
}

/**
 * 轮询 server 子进程的远控会话状态（已连接手机数 + 设备标识），驱动桌面
 * 「等待手机连接 → 手机已连接」状态切换。server 是同机子进程，轮询走回环地址。
 */
function startStatusPolling(broadcast: Broadcast): void {
  stopStatusPolling();
  const poll = async (): Promise<void> => {
    const runtime = activeRuntime;
    if (!runtime || !lastReadyStatus || pairingStatus.state !== "ready") return;
    try {
      const response = await fetch(
        `http://127.0.0.1:${runtime.port}/api/remote-control/status?token=${encodeURIComponent(runtime.token)}`,
        { signal: AbortSignal.timeout(1500) },
      );
      if (!response.ok) return;
      const snapshot = (await response.json()) as {
        mode: string;
        connectedClients: number;
        device: string;
      };
      const remoteConnected = snapshot.mode === "active" && snapshot.connectedClients > 0;
      const key = `${remoteConnected}:${snapshot.device}`;
      if (key === lastBroadcastRemoteKey || !lastReadyStatus) return;
      lastBroadcastRemoteKey = key;
      // 关键：新事实必须写回 `lastReadyStatus` —— 桌面 trigger 图标的 `getStatus`
      // 直接读它；只广播不落值会让图标永远停在「远程控制未开启」。
      const next: Extract<MobilePairingStatus, { state: "ready" }> = {
        ...lastReadyStatus,
        remoteConnected,
        remoteDevice: snapshot.device || lastReadyStatus.remoteDevice,
      };
      lastReadyStatus = next;
      setStatus(broadcast, next);
    } catch {
      // 服务短暂未就绪或正在退出；进程退出由 exit 事件统一清理。
    }
  };
  statusPollTimer = setInterval(() => void poll(), 3000);
  void poll();
}

/**
 * 配对服务视角的「手机已连接」。
 *
 * 手机 RPC 现在经 `@quin/server` 代理到桌面 Host，主进程的远控弹窗靠配对服务轮询
 * `/api/remote-control/status` 得知连接；桌面 trigger 图标用的 `getStatus` 必须读同一份事实，
 * 否则会出现「弹窗显示已连接、图标仍提示未开启」。
 */
export function isMobileRemoteConnected(): boolean {
  return lastReadyStatus?.remoteConnected === true;
}

interface PersistedPairingState {
  version: 1;
  enabled: boolean;
  workspacePath: string;
}

function resolveStateFilePath(): string {
  return join(app.getPath("userData"), "mobile-pairing-state.json");
}

async function readPersistedState(): Promise<PersistedPairingState | null> {
  try {
    const raw = await readFile(resolveStateFilePath(), "utf8");
    const parsed = JSON.parse(raw) as PersistedPairingState;
    if (parsed?.version !== 1 || typeof parsed.enabled !== "boolean") return null;
    return parsed;
  } catch {
    // 首次运行 / 文件损坏都按「从未开启」处理。
    return null;
  }
}

async function writePersistedState(state: PersistedPairingState): Promise<void> {
  try {
    await mkdir(app.getPath("userData"), { recursive: true });
    await writeFile(resolveStateFilePath(), JSON.stringify(state), "utf8");
  } catch {
    // 状态文件写失败只影响「下次启动自动恢复」，不阻塞本次服务。
  }
}

function setStatus(broadcast: Broadcast, next: MobilePairingStatus): MobilePairingStatus {
  pairingStatus = next;
  broadcast(next);
  return next;
}

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => (port > 0 ? resolve(port) : reject(new Error("no free port"))));
    });
  });
}

/** 列出非内部 IPv4 网卡地址（跨设备可达的候选）；顺序保持操作系统的枚举顺序。 */
function listLanIPv4Addresses(): string[] {
  const result: string[] = [];
  for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === "IPv4" && !address.internal) result.push(address.address);
    }
  }
  return result;
}

function buildLanUrls(
  port: number,
  token: string,
): { url: string; altUrls: string[]; loopbackOnly: boolean } {
  const ips = listLanIPv4Addresses();
  const withToken = (host: string) => `http://${host}:${port}/?token=${encodeURIComponent(token)}`;
  const primary = ips[0];
  if (primary === undefined) {
    // 没有可用局域网网卡（典型：无网络的台式机）。回环地址对本机浏览器仍可用，
    // 但必须如实标注 loopbackOnly，让 UI 说明「跨设备不可达」而不是给出一个扫不开的码。
    return { url: withToken("127.0.0.1"), altUrls: [], loopbackOnly: true };
  }
  return {
    url: withToken(primary),
    altUrls: ips.slice(1).map(withToken),
    loopbackOnly: false,
  };
}

function stopPairingChild(): void {
  if (autoRestartTimer) {
    clearTimeout(autoRestartTimer);
    autoRestartTimer = null;
  }
  stopStatusPolling();
  activeRuntime = null;
  lastReadyStatus = null;
  lastBroadcastRemoteKey = "";
  if (!pairingChild) return;
  const child = pairingChild;
  pairingChild = null;
  stoppingIntentionally = true;
  try {
    // Windows 上 spawn 的 node 子进程可能再派生 worker；按进程树结束，避免服务残留监听端口。
    if (process.platform === "win32" && child.pid) {
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    } else {
      child.kill("SIGTERM");
    }
  } catch {
    // 进程已退出的清理竞争按无操作处理。
  }
}

/** 退出清理等待 server 子进程真正退出的上限（更新安装 9s 预算内的子阶段）。 */
const PAIRING_CHILD_EXIT_TIMEOUT_MS = 1_500;

/**
 * 应用退出 / 更新安装时停止配对 server 子进程并等待它真正退出。
 *
 * 该子进程打包态以 ELECTRON_RUN_AS_NODE 复用 Quin Work 可执行文件（活动监视器里显示为
 * Quin Work）；主进程退出不会自动带走它，必须显式回收并等待退出——否则更新安装后旧版本
 * server 会残留（继续监听端口、占用旧 app 路径）。超时后 SIGKILL / taskkill 兜底。
 */
export function stopDesktopMobilePairingForExit(): Promise<void> {
  if (autoRestartTimer) {
    clearTimeout(autoRestartTimer);
    autoRestartTimer = null;
  }
  stopStatusPolling();
  activeRuntime = null;
  lastReadyStatus = null;
  lastBroadcastRemoteKey = "";
  if (!pairingChild) return Promise.resolve();
  const child = pairingChild;
  pairingChild = null;
  stoppingIntentionally = true;
  return new Promise((resolve) => {
    let settled = false;
    let timer: NodeJS.Timeout | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve();
    };
    timer = setTimeout(() => {
      try {
        if (process.platform === "win32" && child.pid) {
          spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
            stdio: "ignore",
            windowsHide: true,
          });
        } else {
          child.kill("SIGKILL");
        }
      } catch {
        // 进程已退出时忽略。
      }
      finish();
    }, PAIRING_CHILD_EXIT_TIMEOUT_MS);
    timer.unref?.();
    child.once("exit", finish);
    child.once("error", finish);
    try {
      // Windows 上 spawn 的 node 子进程可能再派生 worker；按进程树结束，避免服务残留监听端口。
      if (process.platform === "win32" && child.pid) {
        const killer = spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
          stdio: "ignore",
          windowsHide: true,
        });
        killer.once("error", () => {
          try {
            child.kill("SIGKILL");
          } catch {
            // 忽略。
          }
        });
      } else {
        child.kill("SIGTERM");
      }
    } catch {
      finish();
    }
  });
}

function probeHttpReady(url: string, timeoutMs: number): Promise<boolean> {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    const attempt = async (): Promise<void> => {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
        if (response.status < 500) {
          resolve(true);
          return;
        }
      } catch {
        // 服务尚未就绪，继续重试直到超时。
      }
      if (Date.now() - startedAt > timeoutMs) {
        resolve(false);
        return;
      }
      setTimeout(() => void attempt(), 400);
    };
    void attempt();
  });
}

/**
 * 生成 server 启动包装脚本。
 *
 * 为什么需要包装：`dist/entry-http.js` 的内嵌 Provider Config 是 tsup define（编译期
 * 注入），直接以 tsx 跑源码/产物都会缺这个全局。包装脚本在 import 之前从仓库同一份
 * `scripts/builtin-provider-config.mjs` 读出内容并挂到 globalThis，与构建产物等价。
 */
function writePairingWrapper(repoRoot: string): Promise<string> {
  const script = [
    `import { readFileSync } from "node:fs";`,
    `import { resolve } from "node:path";`,
    `import { pathToFileURL } from "node:url";`,
    `const ROOT = ${JSON.stringify(repoRoot)};`,
    `const { loadBuiltinProviderConfig } = await import(pathToFileURL(resolve(ROOT, "scripts/builtin-provider-config.mjs")).href);`,
    `const { environment, content } = await loadBuiltinProviderConfig();`,
    `globalThis.__QUIN_BUILTIN_PROVIDER_CONFIG_JSON__ = content;`,
    `globalThis.__QUIN_ENV__ = environment;`,
    `globalThis.__QUIN_VERSION__ = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf-8")).version;`,
    `await import(pathToFileURL(resolve(ROOT, "packages/server/dist/entry-http.js")).href);`,
    "",
  ].join("\n");
  const wrapperPath = join(tmpdir(), "quin-mobile-pairing-server.mjs");
  return writeFile(wrapperPath, script, "utf8").then(() => wrapperPath);
}

async function startPairing(
  workspacePath: string,
  broadcast: Broadcast,
  logger: PairingLogger,
): Promise<MobilePairingStatus> {
  stopPairingChild();
  stoppingIntentionally = false;
  unexpectedExitStreak = 0;
  setStatus(broadcast, { state: "starting" });

  const assets = resolveServerAssets();
  if (!assets) {
    logger.warn("[mobile-pairing] 未找到 @quin/server 发行产物、web 静态目录或 tsx loader");
    return setStatus(broadcast, {
      state: "error",
      message: "server runtime assets not found",
    });
  }
  if (!assets.packaged) {
    await writePairingWrapper(assets.repoRoot);
    warnIfWebStaticBuildIsStale(assets, logger);
  }

  const port = await findFreePort();
  const token = createUuid().replace(/-/gu, "");

  // 手机远控的 agent 由桌面 Host 提供（见 `mobileRelayServer` / `/api/host-relay`）：
  // 配对服务只托管静态页与 relay，不再自己 spawn agent —— 双 runtime 会让手机与桌面
  // 各写一套会话状态，表现为「手机在聊、桌面看不到」。

  const serverEnv = {
    ...process.env,
    PORT: String(port),
    QUIN_SERVER_HOST: "0.0.0.0",
    QUIN_WEB_STATIC_ROOT: assets.webStaticRoot,
    QUIN_SERVER_AUTH_TOKEN: token,
    QUIN_SERVER_WORKSPACE: workspacePath,
  };

  // 打包态：app.asar 里已有编译好的 entry-http.js（define 已注入 version/env/provider config），
  // 不需要 tsx 与 wrapper——直接用 Electron 自带的 Node 运行时（ELECTRON_RUN_AS_NODE=1）
  // 跑它，不依赖用户机器 PATH 上的 node（安装版机器通常没有 node）。
  // 开发态：PATH 上的 node + tsx loader + wrapper（wrapper 内用 tsx 读源码版 provider 配置）。
  const child = assets.packaged
    ? spawn(process.execPath, [assets.serverEntry], {
        cwd: tmpdir(),
        env: { ...serverEnv, ELECTRON_RUN_AS_NODE: "1" },
        stdio: ["ignore", "ignore", "pipe"],
        windowsHide: true,
      })
    : spawn(
        "node",
        [
          // Bugfix: Windows 下 --import 传盘符路径会被 ESM loader 当成 `d:` 协议
          // （ERR_UNSUPPORTED_ESM_URL_SCHEME），必须传 file:// URL。
          "--import",
          pathToFileURL(assets.tsxLoader).href,
          // Bugfix: 入口脚本不能传绝对路径/file URL——tsx 的 resolver 会把 Windows 盘符
          // URL 当相对路径再拼上 cwd（且 8.3 短目录名会被二次编码）。改成 cwd=tmpdir +
          // 相对文件名，wrapper 内部全部用 ROOT 绝对路径自解析。
          "quin-mobile-pairing-server.mjs",
        ],
        {
          cwd: tmpdir(),
          env: { ...serverEnv, QUIN_REPO_ROOT: assets.repoRoot },
          stdio: ["ignore", "ignore", "pipe"],
          windowsHide: true,
        },
      );
  pairingChild = child;
  child.on("error", (error) => {
    logger.warn(`[mobile-pairing] server 子进程启动失败: ${error.message}`);
    if (pairingChild === child) {
      pairingChild = null;
      setStatus(broadcast, { state: "error", message: error.message });
    }
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    logger.info(`[mobile-pairing] server stderr: ${chunk.toString().trimEnd()}`);
  });
  child.on("exit", (code) => {
    if (pairingChild !== child) return;
    pairingChild = null;
    stopStatusPolling();
    activeRuntime = null;
    lastReadyStatus = null;
    if (stoppingIntentionally) return;
    // 用户主动停止会先置位 stoppingIntentionally；非人为退出（崩溃/被杀）按持久化
    // 语义自动重启（有连败上限），让「已就绪」状态在桌面整个生命周期内自愈。
    logger.warn(`[mobile-pairing] server 意外退出 code=${code ?? "null"}`);
    unexpectedExitStreak += 1;
    if (unexpectedExitStreak > 3) {
      logger.warn("[mobile-pairing] 连续意外退出超过 3 次，停止自动重启");
      setStatus(broadcast, { state: "idle" });
      return;
    }
    setStatus(broadcast, { state: "starting" });
    autoRestartTimer = setTimeout(() => {
      autoRestartTimer = null;
      if (!pairingChild) void startPairing(workspacePath, broadcast, logger);
    }, 3000);
  });

  const loopback = `http://127.0.0.1:${port}/?token=${encodeURIComponent(token)}`;
  // 本机实测 server 冷启动约 10-20s（服务集合初始化），45s 是留了余量的上限。
  const ready = await probeHttpReady(loopback, 45000);
  if (!ready || pairingChild !== child) {
    if (pairingChild === child) stopPairingChild();
    logger.warn("[mobile-pairing] server 未在超时内就绪");
    return setStatus(broadcast, {
      state: "error",
      message: "mobile web service did not become ready in time",
    });
  }
  logger.info(`[mobile-pairing] server 就绪 port=${port}`);
  const urls = buildLanUrls(port, token);
  // 服务就绪即写入持久化状态：桌面重启后自动恢复（用户点「停止」时再清除）。
  await writePersistedState({ version: 1, enabled: true, workspacePath });
  // 开始轮询手机连接状态，驱动「等待手机连接 → 手机已连接」切换。
  activeRuntime = { port, token };
  // 配对服务每次启动/重启都重新交接 Host relay（Host 通常先就绪，信息缓存在模块级）。
  void flushMobileRelayToServer();
  lastReadyStatus = {
    state: "ready",
    url: urls.url,
    altUrls: urls.altUrls,
    loopbackOnly: urls.loopbackOnly,
    remoteConnected: false,
    remoteDevice: resolveLocalDeviceLabel(),
  };
  lastBroadcastRemoteKey = "";
  startStatusPolling(broadcast);
  return setStatus(broadcast, lastReadyStatus);
}

/**
 * 「停止」入口：把 server 子进程切到 offline 模式但**不杀死进程**——
 * 对齐官方 relay 语义：桌面停止后，手机端已打开/刷新的页面仍由同一服务托管，
 * 展示「桌面端已离线」页与「重新连接」按钮，而不是浏览器连接错误。
 * 服务进程在桌面应用退出时（onShutdown → stopPairingChild）才真正结束。
 */
async function goOfflineKeepServer(broadcast: Broadcast): Promise<MobilePairingStatus> {
  const runtime = activeRuntime;
  stopStatusPolling();
  activeRuntime = null;
  lastReadyStatus = null;
  lastBroadcastRemoteKey = "";
  // 置位后子进程退出不再触发自动重启（stop 语义由本函数收尾）。
  stoppingIntentionally = true;
  if (autoRestartTimer) {
    clearTimeout(autoRestartTimer);
    autoRestartTimer = null;
  }
  if (runtime) {
    try {
      await fetch(
        `http://127.0.0.1:${runtime.port}/api/remote-control/offline?token=${encodeURIComponent(runtime.token)}`,
        { method: "POST", signal: AbortSignal.timeout(1500) },
      );
    } catch {
      // 服务已自行退出时按已停止处理。
    }
  }
  return setStatus(broadcast, { state: "idle" });
}

export function registerDesktopMobilePairingIpc(options: {
  logger: PairingLogger;
  /** 向所有窗口广播状态（服务意外退出时 UI 据此回退）。 */
  broadcast: (channel: string, payload: MobilePairingStatus) => void;
  onShutdown?: (cleanup: () => Promise<void>) => void;
}): void {
  const broadcast: Broadcast = (payload) => {
    options.broadcast(PlatformChannels.MobilePairingStatus, payload);
  };

  const startOrRestart = (workspacePath: string): Promise<MobilePairingStatus> =>
    startPairing(workspacePath, broadcast, options.logger);

  ipcMain.handle(
    PlatformChannels.MobilePairingStart,
    (_event, payload: { workspacePath?: string }) => {
      const workspacePath = typeof payload?.workspacePath === "string" ? payload.workspacePath : "";
      if (!workspacePath) {
        return setStatus(broadcast, { state: "error", message: "workspacePath is required" });
      }
      return startOrRestart(workspacePath);
    },
  );

  ipcMain.handle(PlatformChannels.MobilePairingStop, async () => {
    // 显式停止是唯一清除持久化的路径：之后应用重启不再自动恢复。
    void writePersistedState({ version: 1, enabled: false, workspacePath: "" });
    // 服务切离线但保持存活，手机端页面继续展示「桌面端已离线」。
    return await goOfflineKeepServer(broadcast);
  });

  ipcMain.handle(
    PlatformChannels.MobilePairingRefresh,
    // 刷新二维码 = 轮换令牌。令牌在启动参数里，只能重启服务来换。
    (_event, payload: { workspacePath?: string }) =>
      startOrRestart(
        typeof payload?.workspacePath === "string" ? payload.workspacePath : "",
      ),
  );

  // 对话框打开时先查再决定是否 start：服务已在运行就直接复用当前二维码，
  // 否则每次打开弹窗都会重启服务换令牌，用户就得重新扫码。
  ipcMain.handle(PlatformChannels.MobilePairingGetStatus, () => pairingStatus);

  options.onShutdown?.(async () => {
    await stopDesktopMobilePairingForExit();
  });

  // 【持久化恢复】应用启动时，若上次会话开启了配对服务，则自动拉起（广播会在
  // 窗口创建后送达；对话框打开时也会经 GetStatus 拿到最新状态）。
  void (async () => {
    const persisted = await readPersistedState();
    if (!persisted?.enabled || !persisted.workspacePath) return;
    if (!existsSync(persisted.workspacePath)) {
      // 工作区目录已不存在，自动恢复没有意义，清除持久化避免每次启动都空转。
      await writePersistedState({ version: 1, enabled: false, workspacePath: "" });
      return;
    }
    options.logger.info(`[mobile-pairing] 自动恢复上次会话的配对服务: ${persisted.workspacePath}`);
    await startOrRestart(persisted.workspacePath);
  })();
}

export function getMobilePairingStatus(): MobilePairingStatus {
  return pairingStatus;
}
