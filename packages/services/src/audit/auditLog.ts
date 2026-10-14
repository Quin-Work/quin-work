import { appendFile, mkdir, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { isAuditEvent, sanitizeAuditDetail, type AuditEvent, type AuditEventClass } from "./events.js";

/**
 * 追加式审计日志（PRD-Luan-Work.md FR-4.7，P0；NFR-S8）。
 *
 * 三条不可协商的性质：
 *   ① **只追加**。接口里没有 update / delete / truncate；写盘用 `appendFile`，
 *      不存在「重写整文件」的路径，所以任何调用方都无法悄悄抹掉历史。
 *   ② **文件权限属主可读写**（0600）。审计文件是长期留存物，不能让同机其他用户读到。
 *   ③ **分段只新增、不覆盖**。超过体积上限时换一个新段继续写，旧段原样保留——
 *      磁盘打满应该是「写不进新事件」，而不是「把旧事件吞掉」。
 *
 * 只读接口（`read` / `exportJsonl`）会把损坏行作为显式错误抛出，而不是静默跳过：
 * 审计出现空洞时，最坏的结果是没人知道有空洞。
 */

export const AUDIT_LOG_DIRECTORY_NAME = "audit";
export const AUDIT_LOG_SEGMENT_PREFIX = "audit-";
export const AUDIT_LOG_SEGMENT_SUFFIX = ".jsonl";
export const DEFAULT_AUDIT_SEGMENT_MAX_BYTES = 8 * 1024 * 1024;

const FILE_MODE_OWNER_ONLY = 0o600;
const DIRECTORY_MODE_OWNER_ONLY = 0o700;

export interface AuditQuery {
  actor?: string;
  classes?: readonly AuditEventClass[];
  /** 含边界。 */
  since?: Date | string;
  /** 含边界。 */
  until?: Date | string;
}

export interface AuditLog {
  /** 写入一条事件；返回落在哪个分段，便于定位。 */
  append(event: AuditEvent): Promise<{ segment: string }>;
  /** 按时间升序返回匹配事件。 */
  read(query?: AuditQuery): Promise<AuditEvent[]>;
  /** 导出为 JSONL 文本（每行一个事件，以 `\n` 结尾）。 */
  exportJsonl(query?: AuditQuery): Promise<string>;
  /** 当前存在的分段文件名，按时间升序。 */
  listSegments(): Promise<string[]>;
}

export interface FileAuditLogOptions {
  /** 审计目录；分段文件写在其中。 */
  directory: string;
  /** 单段体积上限，超出后新建分段。 */
  segmentMaxBytes?: number;
  now?: () => Date;
}

function toTimestamp(value: Date | string | undefined, fallback: number): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") {
    const parsed = new Date(value).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function matchesQuery(event: AuditEvent, query: AuditQuery): boolean {
  if (query.actor !== undefined && event.actor !== query.actor) return false;
  if (query.classes && query.classes.length > 0 && !query.classes.includes(event.class)) {
    return false;
  }
  const at = new Date(event.at).getTime();
  if (query.since !== undefined && at < toTimestamp(query.since, Number.NEGATIVE_INFINITY)) {
    return false;
  }
  if (query.until !== undefined && at > toTimestamp(query.until, Number.POSITIVE_INFINITY)) {
    return false;
  }
  return true;
}

export function createFileAuditLog(options: FileAuditLogOptions): AuditLog {
  const { directory } = options;
  const segmentMaxBytes = options.segmentMaxBytes ?? DEFAULT_AUDIT_SEGMENT_MAX_BYTES;
  const now = options.now ?? (() => new Date());
  let activeSegment: string | undefined;

  const segmentNameFor = (at: Date): string =>
    `${AUDIT_LOG_SEGMENT_PREFIX}${at.toISOString().replace(/[:.]/g, "-")}${AUDIT_LOG_SEGMENT_SUFFIX}`;

  const ensureDirectory = async (): Promise<void> => {
    await mkdir(directory, { recursive: true, mode: DIRECTORY_MODE_OWNER_ONLY });
  };

  /**
   * 取一个尚未被占用的分段名。
   *
   * 时间戳只到毫秒，同一毫秒内的两次「另起分段」会算出同名；若直接复用，第二次写入就会
   * 落进第一次的段里，`segmentMaxBytes` 的语义随之失效（超限却不再分新段）。
   * 追加序号比提高时间精度可靠，也不依赖调用方的时钟质量。
   */
  const allocateSegmentPath = async (at: Date, taken: readonly string[]): Promise<string> => {
    const base = segmentNameFor(at).slice(0, -AUDIT_LOG_SEGMENT_SUFFIX.length);
    for (let suffix = 1; ; suffix += 1) {
      const candidate = `${base}${suffix === 1 ? "" : `-${suffix}`}${AUDIT_LOG_SEGMENT_SUFFIX}`;
      if (!taken.includes(candidate)) return join(directory, candidate);
    }
  };

  const listSegmentNames = async (): Promise<string[]> => {
    let entries: string[];
    try {
      entries = await readdir(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
    return entries
      .filter(
        (name) =>
          name.startsWith(AUDIT_LOG_SEGMENT_PREFIX) && name.endsWith(AUDIT_LOG_SEGMENT_SUFFIX),
      )
      .sort();
  };

  const listSegmentPaths = async (): Promise<string[]> =>
    (await listSegmentNames()).map((name) => join(directory, name));

  /**
   * 选定写入段。已有的当前段写满时**另起**新段，不重命名、不覆盖：
   * 重命名会让正在读旧段名的调用方拿到「文件不见了」，比写新段更难排查。
   */
  const resolveWritableSegment = async (at: Date): Promise<string> => {
    await ensureDirectory();
    if (activeSegment) {
      const size = await stat(activeSegment).then(
        (stats) => stats.size,
        () => 0,
      );
      if (size < segmentMaxBytes) return activeSegment;
    }

    const existing = await listSegmentPaths();
    const latest = existing.at(-1);
    if (latest) {
      const size = await stat(latest).then(
        (stats) => stats.size,
        () => 0,
      );
      // 进程重启后沿用最后一个未写满的段，避免每次启动都产生一个只含一行的事件段。
      if (size < segmentMaxBytes) {
        activeSegment = latest;
        return latest;
      }
    }

    const created = await allocateSegmentPath(at, await listSegmentNames());
    activeSegment = created;
    return created;
  };

  const readAll = async (): Promise<AuditEvent[]> => {
    const events: AuditEvent[] = [];
    for (const path of await listSegmentPaths()) {
      let content: string;
      try {
        content = await readFile(path, "utf8");
      } catch (error) {
        throw new Error(`Audit segment could not be read: ${path}`, { cause: error });
      }

      const lines = content.split("\n");
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index]?.trim();
        if (!line) continue;

        let parsed: unknown;
        try {
          parsed = JSON.parse(line);
        } catch {
          // 静默跳过等于制造审计空洞且无人知晓。
          throw new Error(
            `Audit segment ${path} line ${index + 1} is not valid JSON. ` +
              "Refusing to return a partial audit view; restore the segment from backup.",
          );
        }
        if (!isAuditEvent(parsed)) {
          throw new Error(
            `Audit segment ${path} line ${index + 1} is not a supported audit event record.`,
          );
        }
        events.push({
          ...parsed,
          ...(parsed.detail ? { detail: sanitizeAuditDetail(parsed.detail) } : {}),
        });
      }
    }

    return events.sort((left, right) => left.at.localeCompare(right.at));
  };

  return {
    async append(event) {
      // 写入前再收敛一次 detail：调用方可能直接构造事件对象绕过 buildAuditEvent。
      const sanitized: AuditEvent = {
        ...event,
        ...(event.detail ? { detail: sanitizeAuditDetail(event.detail) } : {}),
      };
      const segment = await resolveWritableSegment(now());
      await appendFile(segment, `${JSON.stringify(sanitized)}\n`, {
        encoding: "utf8",
        mode: FILE_MODE_OWNER_ONLY,
      });
      return { segment };
    },
    async read(query) {
      const events = await readAll();
      return query ? events.filter((event) => matchesQuery(event, query)) : events;
    },
    async exportJsonl(query) {
      const events = await this.read(query);
      return events.map((event) => `${JSON.stringify(event)}\n`).join("");
    },
    async listSegments() {
      return await listSegmentNames();
    },
  };
}
