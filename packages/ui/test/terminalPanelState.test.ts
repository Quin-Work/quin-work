import assert from "node:assert/strict";
import test from "node:test";
import {
  closeTerminalSession,
  createTerminalSession,
  createWorkspaceTerminalState,
  ensureWorkspaceTerminalState,
  exitTerminalSession,
  formatTerminalTabTitle,
  getNextTerminalSessionIndex,
  getTerminalSessionCloseAction,
  type TerminalPanelState,
  type TerminalSessionDescriptor,
} from "../src/terminal/terminalPanelState.js";

/**
 * 终端面板的会话状态机（`packages/ui/src/terminal/terminalPanelState.ts`）。
 *
 * 它同时是**编号的唯一事实来源**、**标签标题的生成规则**和**关闭/退出两条路径的分叉点**。
 * 这里按可观察契约钉住三件事：
 * 1. 编号是创建时从现存 session 推导出来的最小空位，关掉 2 之后再开会补回 2；
 * 2. 手动关闭只收起面板/缩短列表，PTY 自己退出则连 session 与 workspace 记录一起删掉；
 * 3. 每个负例之前先给一条同结构的合法输入，证明判定本身能通过，避免负例假通过。
 */

const services = { id: "services-stub" } as unknown as TerminalSessionDescriptor["services"];

function descriptor(id: string, index: number, workspaceKey: string): TerminalSessionDescriptor {
  return { id, workspaceKey, services, index, shellLabel: null };
}

function buildState(
  specs: Array<{ id: string; index: number; workspaceKey: string }>,
  activeByWorkspace: Record<string, string> = {},
): TerminalPanelState {
  const sessions: TerminalPanelState["sessions"] = {};
  const workspaces: TerminalPanelState["workspaces"] = {};

  for (const spec of specs) {
    sessions[spec.id] = descriptor(spec.id, spec.index, spec.workspaceKey);
    const workspace = workspaces[spec.workspaceKey] ?? {
      sessionIds: [],
      activeSessionId: spec.id,
    };
    workspace.sessionIds.push(spec.id);
    workspaces[spec.workspaceKey] = workspace;
  }

  for (const [workspaceKey, activeSessionId] of Object.entries(activeByWorkspace)) {
    const workspace = workspaces[workspaceKey];
    if (workspace) {
      workspace.activeSessionId = activeSessionId;
    }
  }

  return { sessions, workspaces };
}

test("新建 workspace 终端状态：编号从 1 开始，session 与 workspace 互相指向同一 id", () => {
  const { session, workspace } = createWorkspaceTerminalState({
    workspaceKey: "D:/repos/quin-work",
    services,
    cwd: "D:/repos/quin-work",
  });

  assert.equal(session.index, 1);
  assert.equal(session.workspaceKey, "D:/repos/quin-work");
  assert.equal(session.cwd, "D:/repos/quin-work");
  assert.equal(session.shellLabel, null);
  assert.equal(session.services, services);
  assert.deepEqual(workspace, { sessionIds: [session.id], activeSessionId: session.id });
});

test("新建 session 只补齐描述符：每次 id 唯一，未传 cwd 时留空而不是空串", () => {
  const first = createTerminalSession({ workspaceKey: "ws", services, index: 1 });
  const second = createTerminalSession({ workspaceKey: "ws", services, index: 2 });

  assert.notEqual(first.id, second.id);
  assert.equal(first.cwd, undefined);
  assert.equal(first.shellLabel, null);
  assert.equal(second.index, 2);

  const anotherWorkspace = createWorkspaceTerminalState({ workspaceKey: "ws2", services });
  assert.notEqual(anotherWorkspace.session.id, first.id);
});

test("标签标题：编号 1 只显示项目名，其余编号追加在项目名之后", () => {
  assert.equal(formatTerminalTabTitle("quin-work", 1), "quin-work");
  assert.equal(formatTerminalTabTitle("quin-work", 2), "quin-work 2");
  assert.equal(formatTerminalTabTitle("quin-work", 10), "quin-work 10");
});

test("标签标题边界：只有恰好等于 1 才走特例，0 与负数照样把编号追加进标题", () => {
  assert.equal(formatTerminalTabTitle("quin-work", 0), "quin-work 0");
  assert.equal(formatTerminalTabTitle("quin-work", -1), "quin-work -1");
});

test("取号：连续占用 1、2、3 之后下一个是 4", () => {
  const state = buildState([
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
    { id: "c", index: 3, workspaceKey: "ws" },
  ]);

  assert.equal(getNextTerminalSessionIndex(state, "ws"), 4);
});

test("取号是补最小空位：关掉编号 2 之后新开 tab 补回 2，而不是继续加到 4", () => {
  const state = buildState([
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
    { id: "c", index: 3, workspaceKey: "ws" },
  ]);
  assert.equal(getNextTerminalSessionIndex(state, "ws"), 4);

  const afterClose = closeTerminalSession(state, "b");

  assert.deepEqual(afterClose.workspaces.ws?.sessionIds, ["a", "c"]);
  assert.equal(getNextTerminalSessionIndex(afterClose, "ws"), 2);
});

test("取号边界：没有 workspace 记录或状态为空时都从 1 开始", () => {
  const populated = buildState([
    { id: "x", index: 1, workspaceKey: "other" },
    { id: "y", index: 2, workspaceKey: "other" },
  ]);

  assert.equal(getNextTerminalSessionIndex({ sessions: {}, workspaces: {} }, "ws"), 1);
  assert.equal(getNextTerminalSessionIndex(populated, "ws"), 1);
  assert.equal(getNextTerminalSessionIndex(populated, "other"), 3);
});

test("取号边界：workspace 挂着的 id 已经没有对应 session 时，这些编号视为未被占用", () => {
  const dangling: TerminalPanelState = {
    sessions: {},
    workspaces: { ws: { sessionIds: ["ghost"], activeSessionId: "ghost" } },
  };

  assert.equal(getNextTerminalSessionIndex(dangling, "ws"), 1);

  const emptyList: TerminalPanelState = {
    sessions: {},
    workspaces: { ws: { sessionIds: [], activeSessionId: "" } },
  };

  assert.equal(getNextTerminalSessionIndex(emptyList, "ws"), 1);
});

test("关闭判定：列表里还有别的 tab 时是 close-session，只剩一个时是 close-panel", () => {
  const three = buildState([
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
    { id: "c", index: 3, workspaceKey: "ws" },
  ]);
  const single = buildState([{ id: "a", index: 1, workspaceKey: "ws" }]);

  assert.equal(getTerminalSessionCloseAction(three, "b"), "close-session");
  assert.equal(getTerminalSessionCloseAction(single, "a"), "close-panel");
});

test("关闭判定负例：未知 id、缺少 workspace 记录、id 不在 workspace 列表里都返回 none", () => {
  const three = buildState([
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
  ]);

  assert.equal(getTerminalSessionCloseAction(three, "nope"), "none");
  assert.equal(
    getTerminalSessionCloseAction({ sessions: three.sessions, workspaces: {} }, "a"),
    "none",
  );
  assert.equal(
    getTerminalSessionCloseAction(
      {
        sessions: three.sessions,
        workspaces: { ws: { sessionIds: [], activeSessionId: "" } },
      },
      "a",
    ),
    "none",
  );
});

test("手动关闭：删掉 session 记录与列表项，活动 tab 回落到前一个，其他 workspace 保持原引用", () => {
  const state = buildState(
    [
      { id: "a", index: 1, workspaceKey: "ws" },
      { id: "b", index: 2, workspaceKey: "ws" },
      { id: "c", index: 3, workspaceKey: "ws" },
      { id: "x", index: 1, workspaceKey: "other" },
    ],
    { ws: "b" },
  );

  const next = closeTerminalSession(state, "b");

  assert.deepEqual(Object.keys(next.sessions).sort(), ["a", "c", "x"]);
  assert.deepEqual(next.workspaces.ws, { sessionIds: ["a", "c"], activeSessionId: "a" });
  assert.equal(next.workspaces.other, state.workspaces.other);
  assert.deepEqual(state.workspaces.ws, { sessionIds: ["a", "b", "c"], activeSessionId: "b" });
});

test("手动关闭首个 tab 时没有前一个可选，活动 tab 顺势落到新的首个", () => {
  const state = buildState(
    [
      { id: "a", index: 1, workspaceKey: "ws" },
      { id: "b", index: 2, workspaceKey: "ws" },
      { id: "c", index: 3, workspaceKey: "ws" },
    ],
    { ws: "a" },
  );

  assert.deepEqual(closeTerminalSession(state, "a").workspaces.ws, {
    sessionIds: ["b", "c"],
    activeSessionId: "b",
  });
});

test("手动关闭非活动 tab 时活动 tab 不动", () => {
  const state = buildState(
    [
      { id: "a", index: 1, workspaceKey: "ws" },
      { id: "b", index: 2, workspaceKey: "ws" },
      { id: "c", index: 3, workspaceKey: "ws" },
      { id: "d", index: 4, workspaceKey: "ws" },
    ],
    { ws: "c" },
  );

  assert.deepEqual(closeTerminalSession(state, "d").workspaces.ws, {
    sessionIds: ["a", "b", "c"],
    activeSessionId: "c",
  });
});

test("手动关闭不变量：无论关掉头、中、尾哪个 tab，活动 tab 都还得在列表里", () => {
  const specs = [
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
    { id: "c", index: 3, workspaceKey: "ws" },
  ];

  for (const closingId of ["a", "b", "c"]) {
    const state = buildState(specs, { ws: closingId });
    const workspace = closeTerminalSession(state, closingId).workspaces.ws;

    assert.ok(workspace);
    assert.equal(workspace.sessionIds.includes(workspace.activeSessionId), true);
    assert.equal(workspace.sessionIds.includes(closingId), false);
  }
});

test("手动关闭负例：最后一个 tab 连记录一起删，未知 id 原样返回", () => {
  const single = buildState([{ id: "a", index: 1, workspaceKey: "ws" }]);
  const three = buildState([
    { id: "a", index: 1, workspaceKey: "ws" },
    { id: "b", index: 2, workspaceKey: "ws" },
  ]);

  // 最后一个 tab 关闭时要真正销毁 session/workspace 记录，否则重新打开会命中已销毁的 PTY。
  assert.deepEqual(closeTerminalSession(single, "a"), { sessions: {}, workspaces: {} });
  assert.equal(closeTerminalSession(three, "nope"), three);
});

test("PTY 退出：多 tab 时等价于手动关闭该 tab，与当前活动 workspace 无关", () => {
  const state = buildState(
    [
      { id: "a", index: 1, workspaceKey: "ws" },
      { id: "b", index: 2, workspaceKey: "ws" },
    ],
    { ws: "b" },
  );

  const exited = exitTerminalSession(state, "b", "ws");

  assert.equal(exited.action, "close-session");
  assert.deepEqual(exited.state, closeTerminalSession(state, "b"));
});

test("PTY 退出：活动 workspace 的最后一个 tab 退出时连 workspace 记录一起清掉，并收起面板", () => {
  const state = buildState([{ id: "a", index: 1, workspaceKey: "ws" }], { ws: "a" });

  const exited = exitTerminalSession(state, "a", "ws");

  assert.equal(exited.action, "close-panel");
  assert.deepEqual(exited.state, { sessions: {}, workspaces: {} });
  assert.notEqual(exited.state, state);
});

test("PTY 退出：非活动 workspace 的最后一个 tab 退出同样清掉记录，但不收起面板", () => {
  const state = buildState(
    [
      { id: "a", index: 1, workspaceKey: "ws" },
      { id: "x", index: 1, workspaceKey: "other" },
    ],
    { ws: "a" },
  );

  const exited = exitTerminalSession(state, "a", "other");

  assert.equal(exited.action, "close-session");
  assert.deepEqual(Object.keys(exited.state.sessions), ["x"]);
  assert.deepEqual(Object.keys(exited.state.workspaces), ["other"]);
  assert.equal(exited.state.sessions.a, undefined);
});

test("PTY 退出负例：未知 id 或 workspace 里没记录的 id 都不动 state 并返回 none", () => {
  const state = buildState([{ id: "a", index: 1, workspaceKey: "ws" }], { ws: "a" });

  const unknown = exitTerminalSession(state, "nope", "ws");
  assert.equal(unknown.action, "none");
  assert.equal(unknown.state, state);

  const unlisted = exitTerminalSession(
    { sessions: state.sessions, workspaces: { ws: { sessionIds: [], activeSessionId: "" } } },
    "a",
    "ws",
  );
  assert.equal(unlisted.action, "none");
});

test("ensure：没有记录时新建一个编号 1 的单 tab workspace，且不改动入参", () => {
  const empty: TerminalPanelState = { sessions: {}, workspaces: {} };

  const ensured = ensureWorkspaceTerminalState(empty, {
    workspaceKey: "ws",
    services,
    cwd: "D:/repos/quin-work",
  });

  const sessions = Object.values(ensured.sessions);
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0]?.index, 1);
  assert.equal(sessions[0]?.workspaceKey, "ws");
  assert.equal(sessions[0]?.cwd, "D:/repos/quin-work");
  assert.deepEqual(ensured.workspaces.ws, {
    sessionIds: [sessions[0]?.id],
    activeSessionId: sessions[0]?.id,
  });
  assert.deepEqual(empty, { sessions: {}, workspaces: {} });
});

test("ensure 幂等：已有存活 session 时返回同一个 state，新传入的 cwd 不会覆盖旧会话", () => {
  const ensured = ensureWorkspaceTerminalState(
    { sessions: {}, workspaces: {} },
    { workspaceKey: "ws", services, cwd: "D:/repos/quin-work" },
  );

  const again = ensureWorkspaceTerminalState(ensured, {
    workspaceKey: "ws",
    services,
    cwd: "D:/elsewhere",
  });

  assert.equal(again, ensured);
  assert.equal(Object.values(again.sessions)[0]?.cwd, "D:/repos/quin-work");
});

test("ensure 修复：workspace 列表里的 id 全是悬空的就当作缺失重建，并保留其他 workspace 的存活 session", () => {
  const state: TerminalPanelState = {
    sessions: { z: descriptor("z", 1, "keep") },
    workspaces: {
      keep: { sessionIds: ["z"], activeSessionId: "z" },
      ws: { sessionIds: ["ghost"], activeSessionId: "ghost" },
    },
  };

  const ensured = ensureWorkspaceTerminalState(state, { workspaceKey: "ws", services });

  assert.equal(Object.keys(ensured.sessions).length, 2);
  assert.equal(ensured.sessions.z, state.sessions.z);
  assert.deepEqual(ensured.workspaces.keep, state.workspaces.keep);
  const rebuiltId = ensured.workspaces.ws?.sessionIds[0];
  assert.ok(rebuiltId);
  assert.notEqual(rebuiltId, "ghost");
  assert.equal(ensured.sessions[rebuiltId]?.workspaceKey, "ws");
  assert.equal(ensured.sessions[rebuiltId]?.index, 1);
});

test("ensure 不越俎代庖：列表里只要还有一个存活 session 就不重建，悬空 id 也照旧留着", () => {
  const state = buildState([{ id: "a", index: 1, workspaceKey: "ws" }], { ws: "a" });
  state.workspaces.ws = { sessionIds: ["ghost", "a"], activeSessionId: "a" };

  const ensured = ensureWorkspaceTerminalState(state, { workspaceKey: "ws", services });

  assert.equal(ensured, state);
  assert.deepEqual(ensured.workspaces.ws?.sessionIds, ["ghost", "a"]);
});
