import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ConversationShareArtifactDescriptor } from "@quin/shared";

/**
 * 自托管分享服务的存储与分享码（PRD-Quin-Work.md FR-4.8）。
 *
 * 契约在 `@quin/shared` 的 conversation-share.ts（wire schema 已完整写好），
 * 这里只负责「怎么存、怎么过期、怎么生成码」，不重新定义形状。
 *
 * 存储选型：单个 JSON 文件 + 原子替换。分享是低频写、读多、单实例自托管场景，
 * 引入 SQLite 迁移账本换不来什么；等到并发写成为真问题再换，届时这份文件就是迁移输入。
 * 制品字节写在同一目录下，与元数据同生命周期（删分享即删字节）。
 */

export interface ConversationShareLimits {
  ttlMs: number;
  /** 发布时可选有效期的下界（`ttlMs` 仍是缺省值）。 */
  minTtlMs?: number;
  /** 发布时可选有效期的上界。 */
  maxTtlMs?: number;
  maxRows: number;
  maxPayloadBytes: number;
  maxArtifactCount: number;
  maxArtifactBytes: number;
  maxTotalArtifactBytes: number;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_CONVERSATION_SHARE_LIMITS: ConversationShareLimits = {
  ttlMs: 7 * ONE_DAY_MS,
  minTtlMs: ONE_DAY_MS,
  maxTtlMs: 30 * ONE_DAY_MS,
  maxRows: 2_000,
  maxPayloadBytes: 8 * 1024 * 1024,
  maxArtifactCount: 32,
  maxArtifactBytes: 64 * 1024 * 1024,
  maxTotalArtifactBytes: 256 * 1024 * 1024,
};

/**
 * 结果物：**保留客户端上传的完整 descriptor**。
 *
 * 为什么不能只抽几个字段存：preview / continuation 要把 descriptor 原样回显，
 * 客户端按 `conversationShareInboundArtifactDescriptorSchema` 校验（`state`、`artifact_version`、
 * `logical_artifact_key`、`ref`、`producer_product_turn_id` 都是必填）。只存展示字段会让
 * 「分享能建、打开就报契约错」。
 *
 * `sha256` / `sizeBytes` 是服务端按**实收字节**算的权威值；上传时已与 descriptor 声明值比对
 * 通过（见 shareRoutes 的 `descriptorMismatch`），因此两者一致，回显时用权威值。
 */
export interface StoredArtifact {
  descriptor: ConversationShareArtifactDescriptor;
  sha256: string;
  sizeBytes: number;
  storedPath: string;
}

export interface StoredPreparation {
  preparationId: string;
  accessMode: "private" | "public_readonly" | "public_importable";
  title: string;
  clientRequestId: string;
  payloadSha256: string;
  artifactCount: number;
  createdAt: number;
  expiresAt: number;
  /** 本次发布选择的有效期（Q7）；老记录没有，按 `expiresAt - createdAt` 推断。 */
  ttlMs?: number;
  /** 发布来源会话（Q7）；超长时客户端不发送。 */
  sourceSessionId?: string;
  artifacts: StoredArtifact[];
  consumedShareCode?: string;
  /**
   * 发布者（审计口径的主体串：userId 或 `shared-root`）。
   *
   * 存在的唯一理由是**授权**：private 分享与撤销端点都要回答「你是不是它的主人」。
   * 老记录没有这个字段（分享是短命数据，不为它写迁移），此时按「没有主人」处理——
   * 只有共享凭据与管理员能撤销它，私有读也拿不到（失败关闭）。
   */
  createdBy?: string;
}

export interface StoredShare {
  shareCode: string;
  /** 制品字节按 preparation 分目录；清理与撤销时必须只删自己那一棵。 */
  preparationId: string;
  shareId: string;
  title: string;
  accessMode: StoredPreparation["accessMode"];
  createdAt: number;
  expiresAt: number;
  rows: readonly unknown[];
  integrity: { projection_sha256: string; artifact_set_sha256: string };
  artifacts: StoredArtifact[];
  /** 从 preparation 继承；见 `StoredPreparation.createdBy`。 */
  createdBy?: string;
  /**
   * 分享状态（Q7）。撤销只是把状态改成 `revoked` 并保留数据，可恢复；
   * 永久删除仍走 `deleteShare`。老记录没有该字段，读取时按 `active` 处理。
   */
  status?: "active" | "revoked";
  revokedAt?: number;
  /** 发布来源会话（Q7），从 preparation 继承。 */
  sourceSessionId?: string;
}

/** 匿名读的结果：过期、已撤销与不存在必须能被调用方区分（3211 / 3212 / 3218 是不同业务码）。 */
export type ShareLookup =
  | { share: StoredShare; expired: boolean; revoked: boolean }
  | undefined;

/**
 * v1 是「只存展示字段」的初稿，形状与本文件当前的 `StoredArtifact` 不兼容。
 * 撞上旧版本或损坏内容一律从空库开始：分享是**有 TTL 的临时数据**，不是权威账本，
 * 为它写迁移或恢复流程不划算（`#ensureLoaded` 的注释同理）。
 */
interface StoreFile {
  version: 2;
  preparations: Record<string, StoredPreparation>;
  shares: Record<string, StoredShare>;
}

const SHARE_CODE_BYTES = 9;

export class ConversationShareStore {
  readonly #directory: string;
  readonly #now: () => number;
  #file: StoreFile = { version: 2, preparations: {}, shares: {} };
  #ready: Promise<void> | undefined;
  #writeChain: Promise<void> = Promise.resolve();

  constructor(options: { directory: string; now?: () => number }) {
    this.#directory = options.directory;
    this.#now = options.now ?? (() => Date.now());
  }

  get directory(): string {
    return this.#directory;
  }

  now(): number {
    return this.#now();
  }

  #storePath(): string {
    return join(this.#directory, "shares.json");
  }

  #artifactDirectory(preparationId: string): string {
    return join(this.#directory, "artifacts", preparationId);
  }

  artifactPath(preparationId: string, artifactId: string): string {
    return join(this.#artifactDirectory(preparationId), artifactId);
  }

  /** 制品字节的落盘目录由 store 负责创建：路径知识只在这一处，调用点不再拼目录。 */
  async ensureArtifactDirectory(preparationId: string): Promise<void> {
    await mkdir(this.#artifactDirectory(preparationId), { recursive: true });
  }

  /**
   * 加载一次，返回同一个 promise。
   *
   * **必须是 memoized promise，不能是「布尔已置位 + 读完后赋值」**：布尔版本会让第二个调用者
   * 在「标记已加载、但文件还没读完」的窗口里直接改内存，随后第一个调用读完文件把整个
   * `#file` 换掉——刚才那次写入被无声丢弃。启动时的 `pruneExpired()` 与第一次写入正好落在
   * 这个窗口里，表现是「刚建好的 preparation 立刻查不到」（2026-09 实测，见测试注释）。
   */
  #ensureLoaded(): Promise<void> {
    this.#ready ??= (async () => {
      try {
        const raw = await readFile(this.#storePath(), "utf8");
        const parsed = JSON.parse(raw) as StoreFile;
        if (parsed?.version === 2) this.#file = parsed;
      } catch {
        // 首次运行或文件损坏：从空库开始。已损坏的内容不会被覆盖式修复，
        // 而是由下一次写入整体替换——分享数据不是权威账本，不值得为它加恢复流程。
        this.#file = { version: 2, preparations: {}, shares: {} };
      }
    })();
    return this.#ready;
  }

  /** 原子替换：先写临时文件再 rename，避免半截 JSON 留在磁盘上。 */
  async #persist(): Promise<void> {
    await mkdir(this.#directory, { recursive: true });
    const temporary = `${this.#storePath()}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(this.#file, null, 2), "utf8");
    await rename(temporary, this.#storePath());
  }

  async #mutate<T>(run: () => T): Promise<T> {
    await this.#ensureLoaded();
    const result = run();
    this.#writeChain = this.#writeChain.then(
      () => this.#persist(),
      () => this.#persist(),
    );
    await this.#writeChain;
    return result;
  }

  async createPreparation(input: {
    accessMode: StoredPreparation["accessMode"];
    title: string;
    clientRequestId: string;
    payloadSha256: string;
    artifactCount: number;
    limits: ConversationShareLimits;
    /** 本次发布选择的有效期；越界应由路由先行拒绝。 */
    ttlMs?: number;
    sourceSessionId?: string;
    createdBy?: string;
  }): Promise<StoredPreparation> {
    return await this.#mutate(() => {
      const createdAt = this.#now();
      const ttlMs = input.ttlMs ?? input.limits.ttlMs;
      const preparation: StoredPreparation = {
        accessMode: input.accessMode,
        artifactCount: input.artifactCount,
        artifacts: [],
        clientRequestId: input.clientRequestId,
        createdAt,
        ...(input.createdBy ? { createdBy: input.createdBy } : {}),
        expiresAt: createdAt + ttlMs,
        payloadSha256: input.payloadSha256,
        preparationId: randomBytes(12).toString("base64url"),
        ...(input.sourceSessionId ? { sourceSessionId: input.sourceSessionId } : {}),
        title: input.title,
        ttlMs,
      };
      this.#file.preparations[preparation.preparationId] = preparation;
      return preparation;
    });
  }

  async getPreparation(preparationId: string): Promise<StoredPreparation | undefined> {
    await this.#ensureLoaded();
    const preparation = this.#file.preparations[preparationId];
    if (!preparation) return undefined;
    // 过期即视为不存在：不主动删除，避免读路径产生写副作用。
    return preparation.expiresAt > this.#now() ? preparation : undefined;
  }

  async addArtifact(preparationId: string, artifact: StoredArtifact): Promise<void> {
    await this.#mutate(() => {
      const preparation = this.#file.preparations[preparationId];
      if (!preparation) throw new Error("preparation_not_found");
      preparation.artifacts.push(artifact);
    });
  }

  /** 生成不与既有码冲突的分享码；72 位熵 + base64url。同步：只读内存中的 #file。 */
  #generateShareCode(): string {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = randomBytes(SHARE_CODE_BYTES).toString("base64url");
      if (!this.#file.shares[code]) return code;
    }
    throw new Error("share_code_collision");
  }

  async confirmShare(input: {
    preparationId: string;
    rows: readonly unknown[];
    integrity: StoredShare["integrity"];
  }): Promise<StoredShare> {
    return await this.#mutate(() => {
      const preparation = this.#file.preparations[input.preparationId];
      if (!preparation) throw new Error("preparation_not_found");

      const share: StoredShare = {
        accessMode: preparation.accessMode,
        artifacts: preparation.artifacts,
        createdAt: this.#now(),
        ...(preparation.createdBy ? { createdBy: preparation.createdBy } : {}),
        expiresAt: preparation.expiresAt,
        integrity: input.integrity,
        preparationId: preparation.preparationId,
        rows: input.rows,
        shareCode: this.#generateShareCode(),
        shareId: randomBytes(12).toString("base64url"),
        ...(preparation.sourceSessionId ? { sourceSessionId: preparation.sourceSessionId } : {}),
        status: "active",
        title: preparation.title,
      };
      this.#file.shares[share.shareCode] = share;
      preparation.consumedShareCode = share.shareCode;
      return share;
    });
  }

  /**
   * 查分享，**包含已过期与 private**。
   *
   * 区分「不存在」与「已过期」是业务码的一部分（3211 / 3212）；private 是否可见由读端点
   * 自己决定——对外一律按「不存在」回答，不泄露「这里有一个你不能看的分享」。
   */
  async findShare(shareCode: string): Promise<ShareLookup> {
    await this.#ensureLoaded();
    const share = this.#file.shares[shareCode];
    if (!share) return undefined;
    return {
      expired: share.expiresAt <= this.#now(),
      revoked: share.status === "revoked",
      share,
    };
  }

  /**
   * 清理过期分享与它们的制品字节，返回被清理的 preparation 数。
   *
   * 过期在 `findShare` 里只是「当作不存在」，字节仍留在磁盘上。自托管实例没人会手动清，
   * 所以在启动时扫一次——这也正是「制品按 preparation 分目录」的用处：删一棵子树即可，
   * 不会误伤别的分享。
   */
  async pruneExpired(): Promise<number> {
    await this.#ensureLoaded();
    const now = this.#now();
    const expiredShares = Object.values(this.#file.shares).filter(
      (share) => share.expiresAt <= now,
    );
    const expiredPreparations = Object.values(this.#file.preparations).filter(
      (preparation) => preparation.expiresAt <= now,
    );
    if (expiredShares.length === 0 && expiredPreparations.length === 0) return 0;

    const preparationIds = new Set([
      ...expiredShares.map((share) => share.preparationId),
      ...expiredPreparations.map((preparation) => preparation.preparationId),
    ]);
    await this.#mutate(() => {
      for (const share of expiredShares) delete this.#file.shares[share.shareCode];
      for (const preparationId of preparationIds) delete this.#file.preparations[preparationId];
    });
    await Promise.all(
      [...preparationIds].map((preparationId) =>
        rm(this.#artifactDirectory(preparationId), { force: true, recursive: true }).catch(
          () => undefined,
        ),
      ),
    );
    return preparationIds.size;
  }

  async ensureDirectory(): Promise<void> {
    await mkdir(dirname(this.#storePath()), { recursive: true });
  }

  /**
   * 撤销分享（FR-4.8 / Q7）：**只改状态，保留数据**，可由发布者恢复。
   *
   * 撤销后持码访客一律按「已撤销」处理（3218 / HTTP 410）；字节与行都不删，
   * 否则「可恢复」就无从谈起。真正抹掉数据走 `deleteShare`。
   *
   * 已过期的分享同样允许撤销：调用方看到的是「这个码不能再用了」，那正是撤销的语义；
   * 报 404 反而会让人以为码错了。
   */
  async revokeShare(shareCode: string): Promise<StoredShare | undefined> {
    return await this.#mutate(() => {
      const share = this.#file.shares[shareCode];
      if (!share) return undefined;
      share.status = "revoked";
      share.revokedAt = this.#now();
      return share;
    });
  }

  /** 恢复已撤销的分享；未撤销过或不存在时返回 undefined（由路由区分 404/409）。 */
  async restoreShare(shareCode: string): Promise<StoredShare | undefined> {
    return await this.#mutate(() => {
      const share = this.#file.shares[shareCode];
      if (!share || share.status !== "revoked") return undefined;
      share.status = "active";
      delete share.revokedAt;
      return share;
    });
  }

  /**
   * 永久删除分享及其制品字节（Q7 管理页的「删除」）。
   * 删掉的字节只有这一棵：制品按 preparation 分目录，不会误伤别的分享。
   */
  async deleteShare(shareCode: string): Promise<StoredShare | undefined> {
    await this.#ensureLoaded();
    const share = this.#file.shares[shareCode];
    if (!share) return undefined;
    const preparationId = share.preparationId;
    await this.#mutate(() => {
      delete this.#file.shares[shareCode];
      delete this.#file.preparations[preparationId];
    });
    await rm(this.#artifactDirectory(preparationId), { force: true, recursive: true }).catch(
      () => undefined,
    );
    return share;
  }

  /**
   * 「我的分享」列表（Q7）：按发布者过滤，创建时间倒序，游标分页。
   *
   * 游标是 `createdAt:shareCode` 的 base64url；用「严格小于」比较，避免同一毫秒内
   * 多条记录在翻页边界重复或漏掉。调用方负责校验 cursor 形状，坏游标当作从头开始。
   */
  async listSharesByCreator(input: {
    createdBy: string;
    cursor?: string | undefined;
    limit: number;
  }): Promise<{ shares: StoredShare[]; nextCursor: string | null }> {
    await this.#ensureLoaded();
    const after = decodeShareCursor(input.cursor);
    const filtered = Object.values(this.#file.shares)
      .filter((share) => share.createdBy === input.createdBy)
      .filter(
        (share) =>
          !after ||
          share.createdAt < after.createdAt ||
          (share.createdAt === after.createdAt && share.shareCode < after.shareCode),
      )
      .sort((left, right) =>
        right.createdAt === left.createdAt
          ? right.shareCode.localeCompare(left.shareCode)
          : right.createdAt - left.createdAt,
      );
    const page = filtered.slice(0, input.limit);
    const last = page.at(-1);
    const hasMore = filtered.length > page.length;
    return {
      shares: page,
      nextCursor: hasMore && last ? encodeShareCursor(last) : null,
    };
  }
}

function encodeShareCursor(share: StoredShare): string {
  return Buffer.from(`${share.createdAt}:${share.shareCode}`, "utf8").toString("base64url");
}

function decodeShareCursor(cursor: string | undefined): { createdAt: number; shareCode: string } | null {
  if (!cursor) return null;
  try {
    const [createdAt, shareCode] = Buffer.from(cursor, "base64url").toString("utf8").split(":");
    const parsed = Number(createdAt);
    if (!Number.isFinite(parsed) || !shareCode) return null;
    return { createdAt: parsed, shareCode };
  } catch {
    return null;
  }
}
