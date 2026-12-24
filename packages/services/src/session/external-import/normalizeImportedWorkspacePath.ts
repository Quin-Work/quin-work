import { normalize, resolve } from "node:path";

/**
 * 导入 taskId 哈希前的规范路径：先 resolve 去掉 `.` / `..` / 尾部斜杠，再在 Windows 下转小写。
 * 只用于「身份键」，不改写实际落库的 workspacePath 元数据。
 */
export function normalizeImportedWorkspacePathForHash(
  workspacePath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const normalized = normalize(resolve(workspacePath));
  return platform === "win32" ? normalized.toLowerCase() : normalized;
}
