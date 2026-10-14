/**
 * 协同房间 id 的门禁。
 *
 * 背景（2026-09-22 真机事故）：`useCollabComposerRoom` 直接拼
 * `` `${workspace}:composer:${resourceId}` `` —— workspace 是 `D:\projects\Luan`，
 * 盘符里的冒号抢走了分隔符的位置，id 过不了协议校验；而这次校验抛错发生在**渲染/副作用**里，
 * 于是整块聊天区被错误边界接管。根因不是"忘了转义"，是**有人绕过了唯一的构造入口**。
 *
 * 这个脚本不判断"这段字符串是不是房间 id"（那需要数据流分析）。它只强制一件事：
 * `packages/ui/src` 与 `packages/desktop/src` 里**不允许出现拼房间 id 的模板串**——
 * 形如 `` `...:composer:...` `` / `` `...:timeline:...` `` 之类的写法必须改成
 * `resolveCollabRoomId(...)`（它负责转义、自证、失败降级）。
 *
 * 与 `check-html-injection-sinks.mjs` 同一套惯例（扫描范围、退出码、可读报告）。
 * 需要放行时会要求写 `@collab-room-id-reviewed: <理由>` 紧邻上一行——和 sink 门禁同样的取舍：
 * 让"我知道我在绕过构造器"这件事在 diff 里可见。
 */

import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SCAN_ROOTS = ["packages/ui/src", "packages/desktop/src"];

const EXCLUDED_DIRS = new Set([
  ".git",
  "bundled-agents",
  "coverage",
  "dist",
  "dist-release",
  "node_modules",
  "out",
]);

const SCAN_EXTENSIONS = new Set([".ts", ".tsx"]);

/** 房间类型来自协议（`COLLAB_ROOM_KINDS`）；这里只认"模板串里出现 :kind:" 这一种形态。 */
const SUSPICIOUS_TEMPLATE =
  /`[^`]*:\s*(composer|timeline|file|whiteboard|artifact)\s*:[^`]*`|\$\{[^}]+\}:\s*(composer|timeline|file|whiteboard|artifact)\s*:/u;

const REVIEW_MARKER = "@collab-room-id-reviewed:";

async function collectFiles(root) {
  const absolute = resolve(REPO_ROOT, root);
  let entries;
  try {
    entries = await readdir(absolute, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      files.push(...(await collectFiles(join(root, entry.name))));
      continue;
    }
    const dot = entry.name.lastIndexOf(".");
    if (dot < 0 || !SCAN_EXTENSIONS.has(entry.name.slice(dot))) continue;
    files.push(join(root, entry.name));
  }
  return files;
}

const violations = [];

for (const root of SCAN_ROOTS) {
  for (const file of await collectFiles(root)) {
    const source = await readFile(resolve(REPO_ROOT, file), "utf8");
    const lines = source.split(/\r?\n/u);
    lines.forEach((line, index) => {
      if (!SUSPICIOUS_TEMPLATE.test(line)) return;
      // 注释里的说明不算违规（例如解释格式的那几行）。
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;
      const previous = index > 0 ? (lines[index - 1] ?? "") : "";
      if (previous.includes(REVIEW_MARKER)) return;
      violations.push({ file, line: index + 1, text: trimmed });
    });
  }
}

if (violations.length > 0) {
  console.error("collab room id check failed: 房间 id 必须经 resolveCollabRoomId 构造");
  for (const violation of violations) {
    console.error(`  ${violation.file}:${violation.line}  ${violation.text}`);
  }
  console.error(
    `\n改用 packages/ui/src/collab/resolveCollabRoomId.ts 的构造器；` +
      `确实需要自己拼时，在上一行写 ${REVIEW_MARKER} <理由>。`,
  );
  process.exit(1);
}

console.log("collab room id check passed: 没有绕过构造器的房间 id 拼接。");
