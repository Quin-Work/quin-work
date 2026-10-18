import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { DesktopPetBounds } from "@quin/shared";

/** 桌宠持久化数据结构。 */
export interface DesktopPetStoreData {
  /** 引导动画是否已完成。 */
  introCompleted: boolean;
  /** 上次保存的窗口位置与尺寸。 */
  bounds?: DesktopPetBounds;
}

/** 桌宠持久化存储接口。 */
export interface DesktopPetStore {
  get(): DesktopPetStoreData;
  patch(patch: Partial<DesktopPetStoreData>): void;
}

const DEFAULT_DATA: DesktopPetStoreData = { introCompleted: false };

/** 校验原始值是否为合法的窗口边界。 */
function isBounds(value: unknown): value is DesktopPetBounds {
  if (typeof value !== "object" || value === null) return false;
  const bounds = value as Record<string, unknown>;
  return (
    typeof bounds.displayId === "number" &&
    typeof bounds.x === "number" &&
    typeof bounds.y === "number" &&
    typeof bounds.width === "number" &&
    typeof bounds.height === "number"
  );
}

/** 解析文件内容；损坏或字段非法时回退默认值。 */
function parse(raw: string): DesktopPetStoreData {
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    return {
      introCompleted: value.introCompleted === true,
      ...(isBounds(value.bounds) ? { bounds: value.bounds } : {}),
    };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

/** 从磁盘读取数据；任何读取异常都回退默认值。 */
function readData(filePath: string): DesktopPetStoreData {
  try {
    if (!existsSync(filePath)) return { ...DEFAULT_DATA };
    return parse(readFileSync(filePath, "utf8"));
  } catch {
    return { ...DEFAULT_DATA };
  }
}

/** 创建桌宠持久化存储；写入时先写临时文件再原子替换。 */
export function createDesktopPetStore(filePath: string): DesktopPetStore {
  let data = readData(filePath);
  return {
    get: () => data,
    patch(patch) {
      const next = { ...data, ...patch };
      mkdirSync(dirname(filePath), { recursive: true });
      // 临时文件名带进程号，避免多实例互相覆盖同一个临时文件。
      const temp = `${filePath}.${process.pid}.tmp`;
      try {
        writeFileSync(temp, JSON.stringify(next, null, 2), "utf8");
        // 不先删除目标：Windows 的 rename 会覆盖已存在的目标文件；
        // 若目标文件被占用（杀毒软件、其他进程读取等），rename 可能抛出 EPERM。
        // 此时仅清理临时文件并保留旧目标文件，再把异常抛给调用方。
        renameSync(temp, filePath);
      } catch (error) {
        rmSync(temp, { force: true });
        throw error;
      }
      // 仅在磁盘写入成功后才提交内存状态。
      data = next;
    },
  };
}
