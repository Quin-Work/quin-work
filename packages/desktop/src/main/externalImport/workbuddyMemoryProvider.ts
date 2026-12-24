/**
 * WorkBuddy 记忆类目 provider：读取 `~/.workbuddy/memory/*.md`（仅普通 `.md` 文件，
 * `.bak` 等跳过；目录忽略），每个文件产出一条全局记忆。
 * 读取失败或空正文条目计入 skipped；目录不存在返回空结果。
 * 只导出扫描逻辑与 provider 对象，注册统一由 categoryRegistry.ts 完成。
 */
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportMemoryItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";

/** 扫描 WorkBuddy 记忆目录，返回可导入条目与跳过计数。 */
export async function scanWorkBuddyMemory(input: {
  home: string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const dir = join(input.home, ".workbuddy", "memory");
  let names: string[] = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    names = entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return { items: [], skipped: 0 };
  }
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  for (const fileName of names) {
    let content: string;
    try {
      content = await readFile(join(dir, fileName), "utf-8");
    } catch {
      skipped += 1;
      continue;
    }
    const trimmed = content.trim();
    if (!trimmed) {
      skipped += 1;
      continue;
    }
    const title = fileName.replace(/\.md$/iu, "");
    items.push({
      kind: "memory",
      key: `workbuddy-memory:${fileName}`,
      title,
      description: `WorkBuddy ${title}`,
      memoryType: "user",
      scope: "global",
      fileName,
      content: `## ${title}\n\n${trimmed}`,
    });
  }
  return { items, skipped };
}

/** WorkBuddy 记忆类目 provider：以当前用户 home 作为根目录扫描。 */
export const workbuddyMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "workbuddy",
  category: "memory",
  scan: () => scanWorkBuddyMemory({ home: homedir() }),
};
