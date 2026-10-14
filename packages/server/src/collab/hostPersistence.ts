import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { CollabPersistenceWriter } from "@luan/collab";

/**
 * 宿主侧的主题落盘（PRD-Luan-Work.md FR-5.13：磁盘**单一序列化器**）。
 *
 * 由服务端为每个房间提供一个 writer：`CollabRoomRegistry` 是唯一的调用方，
 * 因此磁盘上每个房间只有一个写入路径（`AGENTS.md:41`）。
 *
 * 两个必须做对的地方：
 * - **原子写**：先写临时文件再 `rename`。协同快照是"最后一份覆盖上一份"，
 *   半截写入会让下次冷启动读到损坏的文档——这类损坏还很难归因；
 * - **文件名不复用房间 id**：房间 id 里有 `:`、`/`、`\`（Windows 路径）与可能很长的资源 id，
 *   直接当文件名在 Windows 上会失败或造成路径穿越。这里用 sha256 前 32 位做文件名，
 *   原始 id 只进日志。
 */

export interface HostCollabPersistenceOptions {
  /** 快照根目录（PRD 约定 `~/.luan/collab`）。 */
  rootDir: string;
}

export function createHostCollabPersistence(
  options: HostCollabPersistenceOptions,
): (roomId: string) => CollabPersistenceWriter {
  return (roomId: string) => ({
    load: async () => {
      try {
        return new Uint8Array(await readFile(snapshotPath(options.rootDir, roomId)));
      } catch {
        return null;
      }
    },
    write: async (snapshot: Uint8Array) => {
      const target = snapshotPath(options.rootDir, roomId);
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

export function snapshotPath(rootDir: string, roomId: string): string {
  const digest = createHash("sha256").update(roomId).digest("hex").slice(0, 32);
  return join(rootDir, `${digest}.bin`);
}
