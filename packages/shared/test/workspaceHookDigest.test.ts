import assert from "node:assert/strict";
import test from "node:test";
import { createWorkspaceHookDeclarationDigest } from "../src/workspace-hook-digest.js";
import type { WorkspaceHookDefinition } from "../src/workspace-hook-config.js";

/**
 * 工作区 Hook 的**声明摘要**（FR-6 hook 信任存储的键）。
 *
 * 这是安全边界的一部分：用户"信任"的是某个确切的 hook 声明，而信任存储按摘要索引。
 * 两条不变量必须同时成立——
 * ① **确定性**：同一份声明每次都算出同一个摘要（否则每次启动都要求重新信任）；
 * ② **敏感性**：任何语义变化都必须换一个摘要（否则**改过的命令会继承旧的信任**）。
 * ②一旦漏了，等于"改 hook 不需要重新授权"，这是最危险的那种静默失效。
 */

const BASE_INPUT = {
  event: "PreToolUse",
  hook: { command: "echo hi", type: "command" } satisfies WorkspaceHookDefinition,
  hookIndex: 0,
  matcher: "Bash",
  matcherIndex: 0,
  resolvedMaxOutputBytes: 32_768,
  sourceDiscoveryOrder: 0,
  sourceRelativePath: ".quin/config.json",
  defaultTimeoutMs: 60_000,
} as const;

function digest(overrides: Partial<typeof BASE_INPUT> = {}): string {
  return createWorkspaceHookDeclarationDigest({ ...BASE_INPUT, ...overrides });
}

test("确定性：同一份声明多次计算得到同一摘要，且是 sha256 十六进制", () => {
  const first = digest();
  for (let index = 0; index < 5; index += 1) {
    assert.equal(digest(), first);
  }
  assert.match(first, /^[0-9a-f]{64}$/u);
});

test("敏感性：命令文本变化必须换摘要（否则改命令会继承旧信任）", () => {
  assert.notEqual(digest({ hook: { command: "echo bye", type: "command" } }), digest());
  // 只差一个字符也要变。
  assert.notEqual(digest({ hook: { command: "echo hi ", type: "command" } }), digest());
});

test("敏感性：类型从 command 变 process 必须换摘要（执行语义完全不同）", () => {
  assert.notEqual(digest({ hook: { command: "echo hi", type: "process" } }), digest());
});

test("敏感性：process 的 args 顺序与内容都参与摘要", () => {
  const base = digest({
    hook: { args: ["a", "b"], command: "run", type: "process" },
  });
  assert.notEqual(digest({ hook: { args: ["b", "a"], command: "run", type: "process" } }), base);
  assert.notEqual(
    digest({ hook: { args: ["a", "b", "c"], command: "run", type: "process" } }),
    base,
  );
  assert.notEqual(digest({ hook: { args: [], command: "run", type: "process" } }), base);
});

test("敏感性：shell 的三种形态（未设 / true / 字符串）互不相同", () => {
  const unset = digest({ hook: { command: "x", type: "command" } });
  const enabled = digest({ hook: { command: "x", shell: true, type: "command" } });
  const explicit = digest({ hook: { command: "x", shell: "/bin/bash", type: "command" } });

  assert.notEqual(unset, enabled);
  assert.notEqual(enabled, explicit);
  assert.notEqual(unset, explicit);
});

test("敏感性：async 开关参与摘要（同步与异步是两种执行语义）", () => {
  assert.notEqual(
    digest({ hook: { async: true, command: "x", type: "command" } }),
    digest({ hook: { command: "x", type: "command" } }),
  );
});

test("敏感性：来源文件与发现顺序参与摘要（同一条 hook 来自不同文件是不同的信任对象）", () => {
  assert.notEqual(digest({ sourceRelativePath: "quin.json" }), digest());
  assert.notEqual(digest({ sourceDiscoveryOrder: 1 }), digest());
});

test("敏感性：matcher / 下标参与摘要（位置变了就是另一条声明）", () => {
  assert.notEqual(digest({ matcher: "Write" }), digest());
  assert.notEqual(digest({ matcher: null }), digest());
  assert.notEqual(digest({ matcherIndex: 1 }), digest());
  assert.notEqual(digest({ hookIndex: 1 }), digest());
});

test("敏感性：事件名与解析后的配额参与摘要", () => {
  assert.notEqual(digest({ event: "PostToolUse" }), digest());
  assert.notEqual(digest({ resolvedMaxOutputBytes: 1024 }), digest());
});

test("超时按**解析后**的值参与摘要：同值同摘要，异值异摘要", () => {
  const withDefault = digest();
  const withExplicitSameValue = digest({
    hook: { command: "echo hi", timeoutMs: 60_000, type: "command" },
  });
  const withDifferent = digest({
    hook: { command: "echo hi", timeoutMs: 5_000, type: "command" },
  });

  // 摘要认的是"最终生效的超时"，不是"有没有写这个字段"：
  // 显式写一个与默认相同的值，行为上完全一致，因此**不**该要求重新信任。
  assert.equal(withExplicitSameValue, withDefault);
  // 真正改变了生效值时，必须换摘要。
  assert.notEqual(withDifferent, withDefault);
  // **单位不同**：`timeout` 是秒、`timeoutMs` 是毫秒。
  // timeout: 5 与 timeoutMs: 5000 是同一个 5 秒，因此摘要相同；
  assert.equal(
    digest({ hook: { command: "echo hi", timeout: 5, type: "command" } }),
    withDifferent,
  );
  // 而 timeout: 5000（=5000 秒）与 timeoutMs: 5000 是**两个不同的值**——
  // 把单位搞混会让超时差 1000 倍，这里就是那条防线的钉子。
  assert.notEqual(
    digest({ hook: { command: "echo hi", timeout: 5_000, type: "command" } }),
    withDifferent,
  );
});

test("不被摘要的字段：statusMessage 只是展示文案，改它不该要求重新信任", () => {
  assert.equal(
    digest({ hook: { command: "echo hi", statusMessage: "改了文案", type: "command" } }),
    digest(),
  );
});

test("enabled 不参与摘要：开关是运行时策略，不是声明身份", () => {
  assert.equal(digest({ hook: { command: "echo hi", enabled: false, type: "command" } }), digest());
});
