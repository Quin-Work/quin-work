import { dirname, join } from "node:path";
import { createIdentityStore, type IdentityFileContents } from "@quin/identity";
import type { AgentIdentityPromptConfig } from "@quin/core";
import type { UserPersona } from "@quin/shared";

/**
 * 身份文件 → 注入输入（PRD-Quin-Work.md FR-19.11）。
 *
 * 三条边界：
 *
 * 1. **只读，不建文件**：跑一次 CLI 不该顺手在用户目录里造文件；
 *    让 `~/.quin/identity/` 齐备是设置页 `ensureIdentityFiles()` 的职责（FR-19.6）。
 * 2. **没有配置文件就没有这一层**：三个文件都不存在时返回 undefined，
 *    注入内容与历史行为逐字一致（不需要有人先建文件才能用 CLI）。
 * 3. **只做"文件说了什么"**：优先级（设置 > 文件 > 默认）在装配层合并，
 *    这里不猜用户意图，也不把默认值写进返回结构。
 *
 * 目录：身份目录与桌面端**同一个**（`<dataRoot>/identity`，即 `~/.quin/identity`）。
 * CLI 拿到的 `cliStorageRoot` 是 `<dataRoot>/cli`，所以取它的父目录。
 */

export interface IdentityFileSnapshot {
  /** 文件里明确写了的内容；缺席的字段不出现。 */
  readonly identity: AgentIdentityPromptConfig;
  /** 文件里的称呼与名字，供装配层在用户没在设置里配时顶上。 */
  readonly personaFromFiles?: UserPersona;
  readonly directory: string;
}

export function resolveIdentityRootFromCliStorage(cliStorageRoot: string): string {
  return dirname(cliStorageRoot);
}

export async function loadIdentityFromFiles(options: {
  readonly cliStorageRoot: string;
  readonly env?: NodeJS.ProcessEnv;
}): Promise<IdentityFileSnapshot | undefined> {
  const store = createIdentityStore({
    dataRootDir: resolveIdentityRootFromCliStorage(options.cliStorageRoot),
    ...(options.env === undefined ? {} : { env: options.env }),
  });

  // 目录名只在 store 上（解析结果里没有它）：先取出来，后面拼路径与返回都用这一份。
  const directory = store.directory();

  let files: IdentityFileContents;
  try {
    files = await store.read();
  } catch {
    // 读不动（权限、路径被占、自定义目录不存在）时**不阻断会话启动**：
    // 身份是增强项，缺了它 agent 照常工作，只是没有名字与自我介绍。
    return undefined;
  }
  if (files.identity === null && files.soul === null && files.user === null) return undefined;

  const snapshot = await store.snapshot();
  const identity: AgentIdentityPromptConfig = {};
  if (snapshot.assistantNameSource === "file") identity.assistantName = snapshot.assistantName;
  if (snapshot.selfIntroduction !== undefined)
    identity.selfIntroduction = snapshot.selfIntroduction;
  if (snapshot.soul !== undefined && snapshot.soul.prompt.trim().length > 0) {
    identity.soulPrompt = snapshot.soul.prompt;
    identity.soulName = snapshot.soul.name;
  }
  if (snapshot.userProfile !== undefined) {
    identity.userProfile = snapshot.userProfile;
    // 路径只在 meta_user 段的标题里出现——让模型知道这段话是谁说的、从哪来的。
    identity.userProfilePath = join(directory, "USER.md");
  }

  const personaFromFiles: UserPersona = {};
  if (snapshot.assistantNameSource === "file")
    personaFromFiles.assistantName = snapshot.assistantName;
  if (snapshot.userAddressSource === "file" && snapshot.userAddress !== undefined) {
    personaFromFiles.userName = snapshot.userAddress;
  }

  return {
    directory,
    identity,
    ...(Object.keys(personaFromFiles).length === 0 ? {} : { personaFromFiles }),
  };
}
