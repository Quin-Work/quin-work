import assert from "node:assert/strict";
import test from "node:test";
import type { FileSystemPort } from "@quin/contracts";
import {
  formatMemoryRecall,
  MEMORY_BODY_SCAN_LIMIT,
  retrieveMemoryRecall,
  stripFrontmatter,
} from "../src/memory/recall/retrieve.js";

/**
 * 记忆检索的取数层（PRD-Quin-Work.md FR-18.M2）。
 *
 * 断言的重点是"取数策略"而不是打分（打分在 rank 的用例里）：
 *   · 目录里没有记忆时返回空（不能凭空造条目）；
 *   · 命中"正文提到、名字没提"的记忆（清单小的时候要读正文参与打分）；
 *   · 单个文件读失败不影响其它条目；
 *   · 注入块只给片段与路径，并明说"片段不是全文"。
 */

const MANIFEST_FILE = "/memory/MEMORY.md";

/**
 * 低配文件系统：只实现清单扫描与读文本用到的那几个方法。
 * `listDirectory` 必须实现——清单是从目录扫出来的，缺它会让检索"安静地"返回空。
 */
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
    // 清单只读开头几行（readTextFileRange），不是整份读——stub 必须实现它，
    // 否则清单"安静地"变空，检索也就跟着返回空。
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

const memoryFile = (input: {
  description?: string;
  name: string;
  body: string;
  type?: string;
  pinned?: boolean;
  ignored?: boolean;
  invalidated?: boolean;
  expiresAt?: string;
}) =>
  [
    "---",
    `name: ${input.name}`,
    ...(input.description ? [`description: ${input.description}`] : []),
    ...(input.type || input.pinned || input.ignored || input.invalidated || input.expiresAt
      ? ["metadata:"]
      : []),
    ...(input.type ? [`  type: ${input.type}`] : []),
    ...(input.pinned ? ["  pinned: true"] : []),
    ...(input.ignored ? ["  ignored: true"] : []),
    ...(input.invalidated ? ["  invalidated: true"] : []),
    ...(input.expiresAt ? [`  expiresAt: ${input.expiresAt}`] : []),
    "---",
    "",
    input.body,
  ].join("\n");

function memoryDir(files: Record<string, string>): Record<string, string> {
  return { [MANIFEST_FILE]: "- index", ...files };
}

test("没有记忆文件：返回空数组，不凭空造条目", async () => {
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem({ [MANIFEST_FILE]: "" }),
    query: "部署流程",
    rootDir: "/memory",
  });
  assert.deepEqual(result, []);
});

test("正文命中也能被选中：清单小时读正文参与打分", async () => {
  const files = memoryDir({
    "/memory/a.md": memoryFile({
      body: "部署前必须先把数据库迁移跑一遍，否则会回滚失败。",
      description: "发布检查清单",
      name: "release-checklist",
      type: "feedback",
    }),
    "/memory/b.md": memoryFile({
      body: "关于颜色主题的偏好。",
      description: "外观偏好",
      name: "appearance-preference",
      type: "user",
    }),
  });

  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(files),
    query: "数据库迁移",
    rootDir: "/memory",
  });

  assert.equal(result.length, 1, "只有真正相关的那条应当出现");
  assert.equal(result[0]?.name, "release-checklist");
  assert.equal(result[0]?.type, "feedback");
  assert.match(result[0]?.snippet ?? "", /数据库迁移/u);
  assert.ok((result[0]?.matchedTerms.length ?? 0) > 0);
});

test("单个文件读失败不影响其它条目（坏文件不该让检索整体失败）", async () => {
  const files = memoryDir({
    // 清单里有它，但读正文会抛错
    "/memory/broken.md": memoryFile({ body: "坏文件", description: "坏文件", name: "broken" }),
    "/memory/ok.md": memoryFile({
      body: "部署流程的记录",
      description: "部署流程",
      name: "deploy",
    }),
  });
  const fileSystem = fakeFileSystem(files);
  const originalRead = fileSystem.readTextFile.bind(fileSystem);
  (fileSystem as { readTextFile: unknown }).readTextFile = async (request: { path: string }) => {
    if (request.path === "/memory/broken.md") throw new Error("EACCES");
    return await originalRead(request);
  };

  const result = await retrieveMemoryRecall({ fileSystem, query: "部署流程", rootDir: "/memory" });

  assert.ok(
    result.some((entry) => entry.name === "deploy"),
    "好文件仍要被检索到",
  );
  assert.ok(!result.some((entry) => entry.name === "broken"));
});

test("注入块：给片段与路径，并明说片段不是全文", async () => {
  const files = memoryDir({
    "/memory/a.md": memoryFile({
      body: "提交前先跑测试。",
      description: "提交前先跑测试",
      name: "tests",
    }),
  });
  const entries = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(files),
    query: "提交前先跑测试",
    rootDir: "/memory",
  });

  const block = formatMemoryRecall(entries);
  assert.ok(block, "有命中就要有注入块");
  assert.match(block ?? "", /# Recalled memories/);
  assert.match(block ?? "", /file: \/memory\/a\.md/u, "路径必须给全，模型要读全文");
  assert.match(block ?? "", /do not assume the snippet is complete/u);
  assert.equal(formatMemoryRecall([]), undefined, "没有命中的时候不产出标题，避免空段落");
});

test("frontmatter 不参与正文打分：同一句话不该被数两遍", () => {
  const content = ["---", "name: alpha", "description: 提交前先跑测试", "---", "", "正文内容"].join(
    "\n",
  );
  assert.equal(stripFrontmatter(content), "正文内容");
  assert.equal(stripFrontmatter("没有 frontmatter 的正文"), "没有 frontmatter 的正文");
});

test("条目数超过正文扫描阈值：仍然能按清单（名字/描述）检索", async () => {
  const files: Record<string, string> = { [MANIFEST_FILE]: "- index" };
  const total = MEMORY_BODY_SCAN_LIMIT + 5;
  for (let index = 0; index < total; index += 1) {
    files[`/memory/m${index}.md`] = memoryFile({
      body: "无关正文",
      description: index === 0 ? "部署流程规范" : `无关条目 ${index}`,
      name: `m${index}`,
    });
  }
  // MEMORY.md 的 index 内容由 scanMemoryManifest 决定；这里用真实扫描路径即可。
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(files),
    query: "部署流程规范",
    rootDir: "/memory",
  });

  assert.ok(result.length >= 1, "大目录下也要能按描述命中");
  // 候选名优先取 frontmatter 的 `name`（这里是 m0）；命中来自 description。
  assert.equal(result[0]?.name, "m0");
  assert.equal(result[0]?.description, "部署流程规范");
});

test("生命周期（FR-18.M3）：被推翻与已过期的条目不进注入，未到期的照常", async () => {
  const result = await retrieveMemoryRecall({
    fileSystem: fakeFileSystem(
      memoryDir({
        "/memory/invalidated.md": memoryFile({
          body: "部署流程改成了蓝绿发布",
          invalidated: true,
          name: "部署流程",
        }),
        "/memory/expired.md": memoryFile({
          body: "部署流程的临时绕行方案",
          expiresAt: "2020-01-01T00:00:00.000Z",
          name: "部署流程绕行",
        }),
        "/memory/future.md": memoryFile({
          body: "部署流程的下季度计划",
          expiresAt: "2999-01-01T00:00:00.000Z",
          name: "部署流程计划",
        }),
      }),
    ),
    query: "部署流程",
    rootDir: "/memory",
  });

  // 检索结果用 name/filePath（不是 manifest 的 filename）；这里按文件名断言更直观。
  const files = result.map((entry) => entry.filePath.split("/").at(-1));
  assert.deepEqual(files, ["future.md"], `实际注入：${files.join(", ")}`);
});
