/**
 * `node:sqlite` 只读查询工具：外部来源的数据库可能是别的应用正在写的，
 * 打不开/表不存在/损坏时一律返回空结果，不能把整页检测拖垮。
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

// tsup/esbuild 会把动态 import("node:sqlite") 错误改写为 import("sqlite")，
// 因此这里必须走 createRequire（与 chromeCookieManager.ts 同一处理）。
const nodeRequire = createRequire(import.meta.url);

export async function readSqliteRows<T = Record<string, unknown>>(
  dbPath: string,
  sql: string,
): Promise<T[]> {
  if (!existsSync(dbPath)) {
    return [];
  }
  try {
    const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return db.prepare(sql).all() as T[];
    } finally {
      try {
        db.close();
      } catch {
        // close 失败不能穿透
      }
    }
  } catch {
    return [];
  }
}
