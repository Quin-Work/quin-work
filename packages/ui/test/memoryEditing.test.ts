import assert from "node:assert/strict";
import test from "node:test";
import {
  isMemoryDraftDirty,
  isMemoryEntryEditable,
  isMemoryFileChangedError,
  isMemoryIndexProtectedError,
  isMemoryPreviewLimitError,
  isMemorySnapshotStale,
  mergeMemoryFlagsIntoDraft,
} from "../src/settings/memoryEditing.js";

/**
 * 记忆编辑界面的判断规则（PRD-Luan-Work.md FR-18.M4 的 UI 一半）。
 *
 * 这些规则决定了按钮能不能点、要不要弹提示。它们没有组件渲染测试，所以必须在这里锁住：
 * 一条"注定被服务端拒绝的保存"和一条"其实可以保存"的差别，用户是能感觉到的。
 */

test("只有条目可编辑：MEMORY.md 是派生的索引", () => {
  assert.equal(isMemoryEntryEditable({ kind: "item" }), true);
  assert.equal(isMemoryEntryEditable({ kind: "index" }), false);
  assert.equal(isMemoryEntryEditable(undefined), false);
});

test("脏判断按内容逐字比较：回填不算修改", () => {
  const snapshot = { content: "abc", updatedAt: 1 };

  assert.equal(isMemoryDraftDirty(snapshot, "abc"), false, "内容相同就不是未保存状态");
  assert.equal(isMemoryDraftDirty(snapshot, "abc "), true, "一个空格也算修改——记忆是逐字的");
  assert.equal(isMemoryDraftDirty(undefined, "abc"), false, "还没加载出来时不该显示未保存");
});

test("陈旧判断按毫秒容差：0.001ms 内的差异不算磁盘变更", () => {
  const snapshot = { content: "abc", updatedAt: 100 };

  assert.equal(isMemorySnapshotStale({ snapshot, file: { updatedAt: 100.0005 } }), false);
  assert.equal(isMemorySnapshotStale({ snapshot, file: { updatedAt: 100.5 } }), true);
  assert.equal(isMemorySnapshotStale({ snapshot, file: { updatedAt: 99 } }), true, "回退也是变更");
  assert.equal(isMemorySnapshotStale({ snapshot: undefined, file: { updatedAt: 1 } }), false);
});

test("三种服务端错误要能被分开识别（否则提示只能是一句「保存失败」）", () => {
  const changed = Object.assign(new Error("changed"), { code: "PROJECT_MEMORY_FILE_CHANGED" });
  const protectedIndex = Object.assign(new Error("index"), {
    code: "PROJECT_MEMORY_INDEX_PROTECTED",
  });
  const tooLarge = Object.assign(new Error("large"), {
    code: "PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED",
  });

  assert.equal(isMemoryFileChangedError(changed), true);
  assert.equal(isMemoryFileChangedError(protectedIndex), false);
  assert.equal(isMemoryIndexProtectedError(protectedIndex), true);
  assert.equal(isMemoryPreviewLimitError(tooLarge), true);
  assert.equal(isMemoryPreviewLimitError(new Error("plain")), false);
  assert.equal(isMemoryFileChangedError(undefined), false);
  assert.equal(isMemoryFileChangedError("PROJECT_MEMORY_FILE_CHANGED"), false, "只看结构化字段");
});

test("切换标记后合并草稿：frontmatter 用磁盘的，正文用草稿的（别把用户刚写的字丢掉）", () => {
  const fresh = ["---", "name: a", "metadata:", "  pinned: true", "---", "", "磁盘正文", ""].join(
    "\n",
  );
  const draft = [
    "---",
    "name: a",
    "metadata:",
    "  node_type: memory",
    "---",
    "",
    "用户正在编辑的正文",
  ].join("\n");

  const merged = mergeMemoryFlagsIntoDraft({ draft, freshContent: fresh });

  assert.match(merged, /pinned: true/u, "标记必须来自磁盘（它刚刚被写进去）");
  assert.ok(merged.endsWith("用户正在编辑的正文"), "正文必须还是用户草稿的那份");
  assert.doesNotMatch(merged, /node_type/u, "整块 frontmatter 以磁盘为准，不做逐键合并");
});

test("任一边没有 frontmatter 时原样返回草稿：宁可合并失败，也不猜文件结构", () => {
  const draft = "没有 frontmatter 的草稿";

  assert.equal(
    mergeMemoryFlagsIntoDraft({ draft, freshContent: "---\nname: a\n---\n\n正文" }),
    draft,
  );
  assert.equal(
    mergeMemoryFlagsIntoDraft({ draft: "---\nname: a\n---\n\n草稿", freshContent: "正文" }),
    "---\nname: a\n---\n\n草稿",
  );
});
