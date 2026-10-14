import assert from "node:assert/strict";
import test from "node:test";
import { parseCollabRoomId } from "@quin/collab/protocol";
import { resolveCollabRoomId } from "../src/collab/resolveCollabRoomId.js";

/**
 * 协同房间 id 的唯一入口（PRD-Quin-Work.md FR-5）。
 *
 * 这一层的价值全在"**失败不抛错**"上：调用它的是渲染路径（composer / 时间线），
 * 抛出去就等于把用户所在的那块界面交给错误边界——2026-09-22 真机事故就是这么来的。
 * 所以断言分三类：正常构造（含 Windows 路径）、空输入、以及"构造器会抛"的输入必须被降级成 null。
 */

const backslash = String.fromCharCode(92);

test("正常构造：Windows 盘符路径也能构造，且解析回来与原值一致", () => {
  const workspace = `D:${backslash}projects${backslash}Quin`;
  const roomId = resolveCollabRoomId({ kind: "composer", resourceId: "draft", workspace });
  assert.ok(roomId);
  assert.deepEqual(parseCollabRoomId(roomId ?? ""), {
    kind: "composer",
    resourceId: "draft",
    workspace,
  });
});

test("空输入一律 null（不进房间），不抛错", () => {
  assert.equal(resolveCollabRoomId({ kind: "timeline", resourceId: "s1", workspace: "" }), null);
  assert.equal(resolveCollabRoomId({ kind: "timeline", resourceId: "s1", workspace: null }), null);
  assert.equal(
    resolveCollabRoomId({ kind: "timeline", resourceId: "  ", workspace: "local" }),
    null,
  );
  // 两端空白会被去掉再构造
  assert.ok(resolveCollabRoomId({ kind: "timeline", resourceId: " s1 ", workspace: " local " }));
});

test("构造器会抛的输入被降级成 null（渲染路径绝不能被异常穿透）", () => {
  // resourceId 里的换行过不了协议正则 —— buildCollabRoomId 会抛，这里必须不抛。
  const roomId = resolveCollabRoomId({
    kind: "timeline",
    resourceId: "line1\nline2",
    workspace: "local",
  });
  assert.equal(roomId, null);
});
