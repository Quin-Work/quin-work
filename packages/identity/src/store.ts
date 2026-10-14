import { randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import {
  DEFAULT_ASSISTANT_NAME,
  type UserPersonaAutonomy,
  type UserPersonaTone,
} from "@luan/shared/persona";
import {
  applyIdentityFrontmatterPatch,
  identityTemplate,
  parseIdentityDocument,
  soulTemplate,
  userTemplate,
} from "./documents.js";
import {
  IDENTITY_FILE_NAME,
  IDENTITY_FILE_NAMES,
  type IdentityFileName,
  SOUL_FILE_NAME,
  USER_FILE_NAME,
} from "./types.js";
import { type IdentityFileContents, type IdentitySnapshot, resolveIdentity } from "./resolve.js";
import {
  createIdentityWatcher,
  digestIdentityContent,
  type IdentityWatchHandle,
} from "./storeWatch.js";
export type { IdentityWatchHandle } from "./storeWatch.js";

/** 身份目录的环境变量覆盖（PRD-Luan-Work.md FR-19.6）。相对路径按进程工作目录解析。 */
export const IDENTITY_DIR_ENV = "LUAN_IDENTITY_DIR";

export class IdentityStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IdentityStoreError";
  }
}

export function resolveIdentityDirectory(options: {
  readonly dataRootDir: string;
  readonly env?: NodeJS.ProcessEnv;
}): string {
  const override = options.env?.[IDENTITY_DIR_ENV]?.trim();
  if (override) {
    return isAbsolute(override) ? override : resolve(override);
  }
  return join(options.dataRootDir, "identity");
}

export interface IdentityStore {
  /** 身份目录（`LUAN_IDENTITY_DIR` 优先，否则 `<dataRootDir>/identity`）。 */
  directory(): string;
  /** 读三个文件。**不写盘**：看一眼设置不该改磁盘。缺失的文件是 `null`。 */
  read(): Promise<IdentityFileContents>;
  /** 按模板补齐缺失的文件（不覆盖已有内容），返回本次新建的文件名。 */
  ensure(): Promise<readonly IdentityFileName[]>;
  writeIdentity(patch: IdentityDocumentPatch): Promise<void>;
  writeSoul(patch: SoulDocumentPatch): Promise<void>;
  writeUser(patch: UserDocumentPatch): Promise<void>;
  /** 解析成身份快照（FR-19.1 ~ FR-19.5 / FR-19.20）。 */
  snapshot(options?: {
    readonly overlay?: IdentityOverlayInput;
    readonly availableTools?: ReadonlySet<string>;
  }): Promise<IdentitySnapshot>;
  /** 外部改文件即生效（FR-19.7）：去抖后回调；内容没变则**不**回调。 */
  watch(listener: () => void): IdentityWatchHandle;
  /** 导出到某个目录（FR-19.9）。 */
  exportTo(targetDirectory: string): Promise<readonly IdentityFileName[]>;
  /** 从某个目录导入（FR-19.9）。默认覆盖，调用方负责确认。 */
  importFrom(
    sourceDirectory: string,
    options?: { readonly mode?: "replace" | "fill-missing" },
  ): Promise<{
    readonly imported: readonly IdentityFileName[];
    readonly skipped: readonly string[];
  }>;
}

type IdentityDocumentPatch = {
  readonly assistantName?: string | null;
  readonly introduction?: string | null;
};

type SoulDocumentPatch = {
  readonly name?: string | null;
  readonly prompt?: string | null;
  readonly keepCodingInstructions?: boolean | null;
  readonly behavior?: Readonly<Record<string, unknown>> | null;
};

type UserDocumentPatch = {
  readonly address?: string | null;
  readonly relationship?: string | null;
  readonly addressStyle?: string | null;
  readonly allowAssistantToAddressUser?: boolean | null;
  readonly profile?: string | null;
};

interface IdentityOverlayInput {
  readonly assistantName?: string;
  readonly userAddress?: string;
  readonly tone?: UserPersonaTone;
  readonly autonomy?: UserPersonaAutonomy;
}

export interface CreateIdentityStoreOptions {
  /** Luan 数据根目录（`getLuanDataRootDir()`，即 `~/.luan`）；身份目录在它下面的 `identity/`。 */
  readonly dataRootDir: string;
  readonly env?: NodeJS.ProcessEnv;
  /** 外部变更的去抖窗口，默认 200ms。 */
  readonly debounceMs?: number;
}

const DEFAULT_DEBOUNCE_MS = 200;

export function createIdentityStore(options: CreateIdentityStoreOptions): IdentityStore {
  const directory = resolveIdentityDirectory(options);
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  /** 最近一次由**我们**读到/写出的内容摘要：用来判断"变了没有"，避免自写自读的回环。 */
  const digests = new Map<IdentityFileName, string>();

  async function readFileIfRegular(fileName: IdentityFileName): Promise<string | null> {
    const path = join(directory, fileName);
    let stats;
    try {
      stats = await lstat(path);
    } catch {
      return null;
    }
    // 只认普通文件：符号链接指向别处时既不读也不写，免得身份内容从路径之外溜进来。
    if (!stats.isFile()) return null;
    const content = await readFile(path, "utf8");
    digests.set(fileName, digestIdentityContent(content));
    return content;
  }

  async function read(): Promise<IdentityFileContents> {
    const [identity, soul, user] = await Promise.all([
      readFileIfRegular(IDENTITY_FILE_NAME),
      readFileIfRegular(SOUL_FILE_NAME),
      readFileIfRegular(USER_FILE_NAME),
    ]);
    return { identity, soul, user };
  }

  async function ensureDirectory(): Promise<boolean> {
    try {
      const stats = await stat(directory);
      if (!stats.isDirectory()) {
        throw new IdentityStoreError(`身份目录不是一个目录：${directory}`);
      }
      return false;
    } catch (error) {
      if (error instanceof IdentityStoreError) throw error;
      await mkdir(directory, { recursive: true });
      return true;
    }
  }

  async function ensure(): Promise<readonly IdentityFileName[]> {
    await ensureDirectory();
    const created: IdentityFileName[] = [];
    const templates: Record<IdentityFileName, string> = {
      [IDENTITY_FILE_NAME]: identityTemplate(DEFAULT_ASSISTANT_NAME),
      [SOUL_FILE_NAME]: soulTemplate(),
      [USER_FILE_NAME]: userTemplate(),
    };
    for (const fileName of IDENTITY_FILE_NAMES) {
      const existing = await readFileIfRegular(fileName);
      if (existing !== null) continue;
      await writeFileAtomically(fileName, templates[fileName]);
      created.push(fileName);
    }
    return created;
  }

  async function writeFileAtomically(fileName: IdentityFileName, content: string): Promise<void> {
    const path = join(directory, fileName);
    const existing = await lstat(path).catch(() => null);
    if (existing?.isSymbolicLink()) {
      throw new IdentityStoreError(`拒绝写入符号链接：${path}`);
    }
    const temporary = join(directory, `.${fileName}.${randomUUID()}.tmp`);
    // 先写临时文件再改名：外部编辑器读到的永远是完整内容，不会读到写了一半的身份文件。
    await writeFile(temporary, content, "utf8");
    await rename(temporary, path);
    digests.set(fileName, digestIdentityContent(content));
  }

  async function patchDocument(
    fileName: IdentityFileName,
    template: () => string,
    frontmatterPatch: Readonly<Record<string, unknown>>,
    body: string | null | undefined,
  ): Promise<void> {
    await ensureDirectory();
    const current = (await readFileIfRegular(fileName)) ?? template();
    let next = applyIdentityFrontmatterPatch(current, frontmatterPatch);
    if (body !== undefined) {
      next = replaceDocumentBody(next, body);
    }
    await writeFileAtomically(fileName, next);
  }

  return {
    directory: () => directory,
    read,
    ensure,
    async writeIdentity(patch) {
      await patchDocument(
        IDENTITY_FILE_NAME,
        () => identityTemplate(DEFAULT_ASSISTANT_NAME),
        {
          name:
            patch.assistantName === undefined ? undefined : normalizeKeyValue(patch.assistantName),
        },
        patch.introduction,
      );
    },
    async writeSoul(patch) {
      await patchDocument(
        SOUL_FILE_NAME,
        soulTemplate,
        {
          name: patch.name === undefined ? undefined : normalizeKeyValue(patch.name),
          keepCodingInstructions:
            patch.keepCodingInstructions === undefined ? undefined : patch.keepCodingInstructions,
          behavior: patch.behavior === undefined ? undefined : patch.behavior,
        },
        patch.prompt,
      );
    },
    async writeUser(patch) {
      await patchDocument(
        USER_FILE_NAME,
        userTemplate,
        {
          address: patch.address === undefined ? undefined : normalizeKeyValue(patch.address),
          relationship:
            patch.relationship === undefined ? undefined : normalizeKeyValue(patch.relationship),
          addressStyle:
            patch.addressStyle === undefined ? undefined : normalizeKeyValue(patch.addressStyle),
          allowAssistantToAddressUser:
            patch.allowAssistantToAddressUser === undefined
              ? undefined
              : patch.allowAssistantToAddressUser,
        },
        patch.profile,
      );
    },
    async snapshot(snapshotOptions) {
      const files = await read();
      return resolveIdentity({
        files,
        ...(snapshotOptions?.overlay === undefined ? {} : { overlay: snapshotOptions.overlay }),
        ...(snapshotOptions?.availableTools === undefined
          ? {}
          : { availableTools: snapshotOptions.availableTools }),
      });
    },
    watch(listener) {
      return createIdentityWatcher({
        debounceMs,
        digests,
        directory,
        ensureDirectory,
        listener,
      });
    },
    async exportTo(targetDirectory) {
      const files = await read();
      await mkdir(targetDirectory, { recursive: true });
      const exported: IdentityFileName[] = [];
      const contents: Record<IdentityFileName, string | null> = {
        [IDENTITY_FILE_NAME]: files.identity,
        [SOUL_FILE_NAME]: files.soul,
        [USER_FILE_NAME]: files.user,
      };
      for (const fileName of IDENTITY_FILE_NAMES) {
        const content = contents[fileName];
        if (content === null) continue;
        await writeFile(join(targetDirectory, fileName), content, "utf8");
        exported.push(fileName);
      }
      return exported;
    },
    async importFrom(sourceDirectory, importOptions) {
      const mode = importOptions?.mode ?? "replace";
      await ensureDirectory();
      const imported: IdentityFileName[] = [];
      const skipped: string[] = [];
      for (const fileName of IDENTITY_FILE_NAMES) {
        const sourcePath = join(sourceDirectory, fileName);
        const stats = await lstat(sourcePath).catch(() => null);
        if (!stats?.isFile()) {
          skipped.push(`${fileName}：源文件不存在或不是普通文件`);
          continue;
        }
        const content = await readFile(sourcePath, "utf8");
        const parsed = parseIdentityDocument(content);
        if (parsed.hasFrontmatter && parsed.warning) {
          skipped.push(`${fileName}：${parsed.warning}`);
          continue;
        }
        if (mode === "fill-missing" && (await readFileIfRegular(fileName)) !== null) {
          skipped.push(`${fileName}：目标已存在，按"只补缺失"跳过`);
          continue;
        }
        await writeFileAtomically(fileName, content);
        imported.push(fileName);
      }
      return { imported, skipped };
    },
  };
}

/** 正文替换：保留 frontmatter（含未知键），只换 `---` 之后的部分。 */
function replaceDocumentBody(content: string, body: string | null): string {
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const parsed = parseIdentityDocument(content);
  const nextBody = body === null ? "" : body.replace(/^(?:\r\n|\n)+/u, "").replace(/\s+$/u, "");
  if (!parsed.hasFrontmatter) {
    return nextBody.length === 0 ? "" : `${nextBody}${newline}`;
  }
  // `parsed.body` 从闭合 `---` **之后**的换行开始，所以前缀要自己补回那个换行，
  // 否则会拼出 `---正文`（闭合标志与正文粘在一行，之后再解析就会把整段当正文）。
  const prefix = content.slice(0, content.length - parsed.body.length);
  return nextBody.length === 0 ? `${prefix}${newline}` : `${prefix}${newline}${nextBody}${newline}`;
}

function normalizeKeyValue(value: string | null): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
