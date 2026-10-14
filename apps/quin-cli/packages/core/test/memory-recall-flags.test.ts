import assert from "node:assert/strict";
import test from "node:test";
import type { FileSystemPort } from "@quin/contracts";
import {
  formatMemoryRecall,
  MEMORY_BODY_SCAN_LIMIT,
  retrieveMemoryRecall,
} from "../src/memory/recall/retrieve.js";

/**
 * 用户的两处人工干预（PRD-Quin-Work.md FR-18.M4 的「固定」「忽略」在检索层的语义）。
 *
 * 为什么专门测这两条：
 *   · 检索调不准时，用户需要**不写代码**就能表达"这条永远要有"和"这条别再出现"；
 *   · 固定条目如果还参与打分竞争，就等于没说——它必须无条件出现；
 *   · 忽略条目如果还能被注入，用户会以为标记没生效，从此不再信任这套 UI。
 */

const MANIFEST_FILE = "/memory/MEMORY.md";

function fakeFileSystem(files: Record<string, string>): FileSystemPort {
  return {
    async listDirectory(request: { path: string }) {
      const prefix = request.path.endsWith("/") ? request.path : `${request.path}/`;
      const entries = Object.keys(files)
        .filter((path) => path.startsWith(prefix) && path !== request.path)
        .map((path) => ({ kind: "file" as const, path }));
      return { entries, path: request.path };
    },
    async readTextFile(request: { path: string }) {
      const content = files[request.path];
      if (content === undefined) throw new Error(`ENOENT: ${request.path}`);
      return {
        content,
        path: request.path,
        revision: { id: "rev", mtimeMs: 1 },
        sizeBytes: content.length,
      };
    },
    async readBinaryFile() {
      throw new Error("not used");
    },
    async readTextFileRange(request: { limitLines?: number; offsetLine?: number; path: string }) {
      const content = files[request.path];
      if (content === undefined) throw new Error(`ENOENT: ${request.path}`);
      const lines = content.split("\n");
      const start = request.offsetLine ?? 0;
      const end = request.limitLines === undefined ? lines.length : start + request.limitLines;
      return {
        content: lines.slice(start, end).join("\n"),
        path: request.path,
        sizeBytes: content.length,
      };
    },
    async stat(request: { path: string }) {
      return { kind: "file" as const, mtimeMs: 1, path: request.path, sizeBytes: 0 };
    },
  } as unknown as FileSystemPort;
}

function memoryFile(input: {
  name: string;
  body: string;
  description?: string;
  pinned?: boolean;
  ignored?: boolean;
}): string {
  return [
    "---",
    `name: ${input.name}`,
    ...(input.description ? [`description: ${input.description}`] : []),
    "metadata:",
    ...(input.pinned ? ["  pinned: true"] : []),
    ...(input.ignored ? ["  ignored: true"] : []),
    "---",
    "",
    input.body,
  ].join("\n");
}

function memoryDir(files: Record<string, string>): Record<string, string> {
  return { [MANIFEST_FILE]: "- index", ...files };
}

test("忽略的条目不进检索：即使关键词命中也不出现", async () => {
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(
      memoryDir({
        "/memory/ignored.md": memoryFile({
          body: "部署流程已经改成蓝绿发布。",
          description: "部署流程（已过时）",
          ignored: true,
          name: "deploy-deprecated",
        }),
      }),
    ),
    query: "部署流程",
    rootDir: "/memory",
  });

  assert.deepEqual(result, [], "被忽略的条目不能出现在注入结果里");
});

test("固定的条目无条件注入：零关键词命中也在结果最前面", async () => {
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(
      memoryDir({
        "/memory/pinned.md": memoryFile({
          body: "这个仓库的提交信息一律用中文。",
          description: "提交信息语言",
          name: "commit-language",
          pinned: true,
        }),
        "/memory/other.md": memoryFile({
          body: "无关内容。",
          description: "无关条目",
          name: "unrelated",
        }),
      }),
    ),
    query: "数据库迁移",
    rootDir: "/memory",
  });

  assert.equal(result[0]?.name, "commit-language");
  assert.equal(result[0]?.pinned, true);
  assert.deepEqual(result[0]?.matchedTerms, [], "固定不是靠命中词进来的，不该假装有命中");
  assert.match(result[0]?.snippet ?? "", /提交信息一律用中文/u, "固定条目也要有片段");
});

test("固定与关键词命中重叠时只出现一次", async () => {
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(
      memoryDir({
        "/memory/both.md": memoryFile({
          body: "部署前必须确认数据库迁移。",
          description: "部署检查",
          name: "deploy-check",
          pinned: true,
        }),
      }),
    ),
    query: "数据库迁移",
    rootDir: "/memory",
  });

  assert.equal(result.length, 1);
  assert.equal(result[0]?.pinned, true, "同一份记忆既固定又命中时，按固定的语义给出");
});

test("大目录（超过正文扫描阈值）：被选中的条目仍有片段，不是空片段", async () => {
  const files: Record<string, string> = { [MANIFEST_FILE]: "- index" };
  const total = MEMORY_BODY_SCAN_LIMIT + 3;
  for (let index = 0; index < total; index += 1) {
    files[`/memory/m${index}.md`] = memoryFile({
      body: index === 0 ? "只有正文提到数据库迁移。" : "无关正文",
      description: index === 0 ? "部署流程规范" : `无关条目 ${index}`,
      name: `m${index}`,
    });
  }
  files["/memory/pinned.md"] = memoryFile({
    body: "固定条目：一律用中文回复。",
    name: "pinned-note",
    pinned: true,
  });

  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(files),
    query: "部署流程规范",
    rootDir: "/memory",
  });

  const pinned = result.find((entry) => entry.name === "pinned-note");
  const matched = result.find((entry) => entry.name === "m0");
  assert.ok(pinned, "固定条目在大目录下同样要注入");
  assert.match(pinned?.snippet ?? "", /一律用中文回复/u);
  assert.ok(matched, "按描述命中");
  assert.match(matched?.snippet ?? "", /数据库迁移/u, "选中条目的片段必须真的读出来");
});

test("注入块标出固定条目，并说明它每轮都在", async () => {
  const entries = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(
      memoryDir({
        "/memory/pinned.md": memoryFile({
          body: "固定内容。",
          name: "pinned-note",
          pinned: true,
        }),
      }),
    ),
    query: "任何问题",
    rootDir: "/memory",
  });

  const block = formatMemoryRecall(entries);
  assert.match(block ?? "", /\[pinned\]/u, "固定条目要带标记，避免模型误读成「与本轮话题相关」");
  assert.match(block ?? "", /pinned by the user and included in every request/u);
});
