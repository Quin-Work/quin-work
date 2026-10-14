import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  CollabHub,
  encodeCollabFrame,
  parseCollabFrame,
  type CollabHubSession,
  type CollabPersistenceWriter,
} from "@luan/collab";
import { ipcMain, webContents as electronWebContents, type WebContents } from "electron";
import { PlatformChannels } from "@luan/shared";

/**
 * 桌面端协作 hub（PRD-Luan-Work.md FR-5）：**主进程当本机的房间服务**。
 *
 * 为什么不起一个本地 WebSocket 服务：桌面端多个窗口在同一个 Electron 实例里，
 * 主进程转发就是最短路径——不开端口、不引入新的鉴权面（端口一旦打开，本机任何进程都能连），
 * 也不需要在渲染层管理"连哪个端口"。跨机器协同仍走服务端 `/ws/collab`（已有实现与测试）。
 *
 * 房间语义与 Web 端**完全共用** `CollabRoomRegistry`（路由/上限/回收/落盘），这里只做 IPC 搬运：
 * - 每个 `webContents` 懒注册一个订阅者（窗口被销毁时自动退订并离开房间）；
 * - 入站帧先做协议校验（不做校验就等于让渲染层往房间里塞脏数据）；
 * - 出站帧统一走 `CollabFrame` 通道，由接收端自己解析。
 */

export interface DesktopCollabHubHandle {
  dispose(): Promise<void>;
}

export function registerDesktopCollabHub(options: {
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  /** 快照目录（默认 `<storage>/collab`）。 */
  storageDir?: string;
  idleTtlMs?: number;
}): DesktopCollabHubHandle {
  const storageRoot = options.storageDir ?? join(process.cwd(), "collab");
  const sessionsForWebContents = new Map<number, CollabHubSession>();
  // 拒绝原因按订阅者暂存，invoke 的返回值里带回给发起窗口——渲染层必须知道"这帧为什么被拒"，
  // 静默失败会让协同卡在一个没人能解释的状态。
  const lastErrorBySession = new Map<string, string>();
  const hub = new CollabHub({
    ...(options.idleTtlMs !== undefined ? { roomIdleTtlMs: options.idleTtlMs } : {}),
    logger: options.logger,
    onError: (subscriberId: string, message: string) => {
      lastErrorBySession.set(subscriberId, message);
      options.logger.warn("[collab-hub] 帧被拒绝", { message, subscriberId });
    },
    persistenceFactory: createDesktopCollabPersistence(storageRoot),
  });

  const sweepTimer = setInterval(() => {
    void hub.sweep().catch(() => undefined);
  }, 60_000);
  sweepTimer.unref?.();

  function sendToWebContents(webContentsId: number, payload: string): void {
    const target = electronWebContents.fromId(webContentsId);
    if (!target || target.isDestroyed()) return;
    target.send(PlatformChannels.CollabFrame, { payload });
  }

  function sessionFor(sender: WebContents): CollabHubSession {
    const existing = sessionsForWebContents.get(sender.id);
    if (existing) return existing;
    const session = hub.subscribe({
      id: sessionIdOf(sender.id),
      onFrame: (frame) => sendToWebContents(sender.id, encodeCollabFrame(frame)),
      userId: `window-${sender.id}`,
    });
    sessionsForWebContents.set(sender.id, session);
    sender.once("destroyed", () => {
      session.close();
      sessionsForWebContents.delete(sender.id);
    });
    return session;
  }

  ipcMain.handle(PlatformChannels.CollabSend, async (event, raw: unknown) => {
    const payload = readPayload(raw);
    if (!payload) return { error: "缺少协同帧", ok: false };
    const parsed = parseCollabFrame(safeJson(payload));
    if (!parsed.ok) return { error: parsed.error, ok: false };
    const session = sessionFor(event.sender);
    const sessionId = sessionIdOf(event.sender.id);
    const accepted = await session.send(parsed.frame);
    if (accepted) return { ok: true };
    const reason = lastErrorBySession.get(sessionId) ?? "帧被房间拒绝";
    lastErrorBySession.delete(sessionId);
    return { error: reason, ok: false };
  });

  return {
    async dispose() {
      clearInterval(sweepTimer);
      for (const session of sessionsForWebContents.values()) session.close();
      sessionsForWebContents.clear();
      await hub.dispose();
    },
  };
}

function readPayload(raw: unknown): string | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = (raw as { payload?: unknown }).payload;
  return typeof value === "string" && value.length > 0 ? value : null;
}

function safeJson(payload: string): unknown {
  try {
    return JSON.parse(payload) as unknown;
  } catch {
    return null;
  }
}

function sessionIdOf(webContentsId: number): string {
  return `window-${webContentsId}`;
}

/**
 * 桌面端的快照落盘（FR-5.13 的单一写者）：**先写临时文件再 rename**，
 * 文件名用房间 id 的 sha256（roomId 里有 `:`、`/`、Windows 反斜杠，直接当文件名会失败或造成路径穿越）。
 * 与服务端同一套做法，但不共享代码：桌面端不依赖 `@luan/server`，而且这里的根目录来自 app storage。
 */
function createDesktopCollabPersistence(
  rootDir: string,
): (roomId: string) => CollabPersistenceWriter {
  const pathOf = (roomId: string) =>
    join(rootDir, `${createHash("sha256").update(roomId).digest("hex").slice(0, 32)}.bin`);
  return (roomId: string) => ({
    load: async () => {
      try {
        return new Uint8Array(await readFile(pathOf(roomId)));
      } catch {
        return null;
      }
    },
    write: async (snapshot: Uint8Array) => {
      const target = pathOf(roomId);
      await mkdir(dirname(target), { recursive: true });
      const temporary = `${target}.${process.pid}.tmp`;
      try {
        await writeFile(temporary, snapshot);
        await rename(temporary, target);
      } catch (error) {
        await rm(temporary, { force: true }).catch(() => undefined);
        throw error;
      }
    },
  });
}
