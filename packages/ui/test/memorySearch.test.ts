import assert from "node:assert/strict";
import test from "node:test";
import {
  formatMemoryMatchReason,
  matchMemorySearchFields,
  normalizeMemorySearchQuery,
  planMemoryContentReads,
  searchMemoryEntries,
} from "../src/settings/memorySearch.js";

/**
 * 记忆面板的搜索规则（PRD-Luan-Work.md FR-18.M4 的「搜索」）。
 *
 * 没有组件渲染测试，所以"哪条会出现、为什么出现、有没有漏搜"这三件事必须在这里钉住：
 * 只按文件名搜索时用户还能猜到原因，范围扩到正文以后，"列表里这一条凭什么在"
 * 就成了界面必须回答的问题。
 */

const formatMessage = ({ id }: { id: string }): string => id;

function file(name: string, description?: string, updatedAt = 1) {
  return { name, description, updatedAt };
}

test("查询按大小写与首尾空白归一：`  Foo ` 与 `foo` 是同一个查询", () => {
  assert.equal(normalizeMemorySearchQuery("  Foo "), "foo");
  assert.equal(normalizeMemorySearchQuery("\t记忆\n"), "记忆");
  assert.equal(normalizeMemorySearchQuery("   "), "", "纯空白等于没搜索");
});

test("匹配范围是名称 + 描述 + 正文，且每一条都给出理由", () => {
  assert.deepEqual(matchMemorySearchFields({ name: "alpha.md" }, "alpha"), ["name"]);
  assert.deepEqual(matchMemorySearchFields({ name: "alpha.md", description: "部署约定" }, "部署"), [
    "description",
  ]);
  assert.deepEqual(
    matchMemorySearchFields({ name: "alpha.md", content: "正文里提到 beta 的处理" }, "beta"),
    ["content"],
    "只有正文里有这个词时，命中理由必须只说正文",
  );
  assert.deepEqual(
    matchMemorySearchFields(
      { name: "alpha.md", description: "部署约定", content: "正文也提部署" },
      "部署",
    ),
    ["description", "content"],
    "多个字段命中时按 名称 → 描述 → 正文 排列",
  );
  assert.deepEqual(matchMemorySearchFields({ name: "alpha.md" }, "beta"), []);
});

test("正文匹配剥掉 frontmatter：描述命中不能被算成「命中正文」", () => {
  const content = [
    "---",
    "name: alpha",
    "description: 只在 frontmatter 里的词",
    "---",
    "",
    "正文",
  ].join("\n");

  assert.deepEqual(matchMemorySearchFields({ name: "alpha.md", content }, "只在"), []);
  assert.deepEqual(matchMemorySearchFields({ name: "alpha.md", content }, "正文"), ["content"]);

  const withoutFrontmatter = "没有 frontmatter 的正文";
  assert.deepEqual(
    matchMemorySearchFields({ name: "alpha.md", content: withoutFrontmatter }, "没有"),
    ["content"],
    "没有 frontmatter 时整份内容都是正文",
  );
});

test("名称命中不依赖正文是否读过：读不出来的条目仍然按名称 / 描述出现", () => {
  const files = [file("alpha.md", "部署约定"), file("beta.md")];
  const { hits, skipped } = searchMemoryEntries({
    cache: new Map(),
    failed: new Set(["beta.md"]),
    files,
    query: "beta",
  });

  assert.deepEqual(
    hits.map((hit) => hit.file.name),
    ["beta.md"],
    "正文没读出来，但文件名命中就该出现",
  );
  assert.equal(skipped, 1, "同时要如实报告有一条没参与正文搜索");
});

test("未参与搜索的条目数只算读失败的那条，且只在查询非空时出现", () => {
  const files = [file("alpha.md"), file("beta.md")];
  const failed = new Set(["beta.md"]);

  assert.equal(searchMemoryEntries({ cache: new Map(), failed, files, query: "" }).skipped, 0);
  assert.equal(searchMemoryEntries({ cache: new Map(), failed, files, query: "a" }).skipped, 1);
  assert.equal(
    searchMemoryEntries({ cache: new Map(), failed: new Set(), files, query: "a" }).skipped,
    0,
  );
});

test("空查询 = 不过滤：全部条目都在，且一条理由都不标", () => {
  const files = [file("alpha.md"), file("beta.md")];
  const { hits, skipped } = searchMemoryEntries({
    cache: new Map(),
    failed: new Set(),
    files,
    query: "   ",
  });

  assert.deepEqual(
    hits.map((hit) => hit.file.name),
    ["alpha.md", "beta.md"],
  );
  assert.deepEqual(hits[0]?.matches, []);
  assert.equal(skipped, 0);
});

test("正文按目录修订号缓存：快照没变就不重读，快照变了才重读", () => {
  const files = [file("alpha.md", undefined, 100), file("beta.md", undefined, 100)];
  const cache = new Map([
    ["alpha.md", { content: "旧正文", updatedAt: 100 }],
    ["beta.md", { content: "旧正文", updatedAt: 99 }],
  ]);

  assert.deepEqual(
    planMemoryContentReads({ cache, failed: new Set(), files, normalizedQuery: "正文" }),
    ["beta.md"],
    "同一修订号视作已读；修订号不同才是需要重读的那条",
  );
  assert.deepEqual(
    planMemoryContentReads({ cache: new Map(), failed: new Set(), files, normalizedQuery: "" }),
    [],
    "查询为空时一条都不读",
  );
  assert.deepEqual(
    planMemoryContentReads({
      cache: new Map(),
      failed: new Set(["alpha.md", "beta.md"]),
      files,
      normalizedQuery: "正文",
    }),
    [],
    "已经读失败的不重试，否则每次渲染都会再读一遍同一个坏文件",
  );
});

test("缓存项只在修订号对得上时参与匹配：别的修订不能拿旧内容冒充命中", () => {
  const files = [file("alpha.md", undefined, 100)];
  const hits = searchMemoryEntries({
    cache: new Map([["alpha.md", { content: "旧正文", updatedAt: 99 }]]),
    failed: new Set(),
    files,
    query: "旧正文",
  });

  assert.deepEqual(hits.hits, [], "快照已更新，旧缓存的内容不该再算命中");
});

test("命中理由的文案：多字段用 ` · ` 连接，没有命中时返回 null", () => {
  assert.equal(formatMemoryMatchReason({ formatMessage, matches: [] }), null);
  assert.equal(
    formatMemoryMatchReason({ formatMessage, matches: ["content"] }),
    "settings.memory.viewer.match.content",
  );
  assert.equal(
    formatMemoryMatchReason({ formatMessage, matches: ["name", "content"] }),
    "settings.memory.viewer.match.name · settings.memory.viewer.match.content",
  );
});
