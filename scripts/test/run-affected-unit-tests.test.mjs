import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  resolveComparisonBase,
  selectDefaultBranchRef,
} from "../affected-unit-test-baseline.mjs";

test("prefers origin/staging as the default affected-test baseline", () => {
  const availableRefs = new Set(["origin/staging", "origin/main"]);

  const selected = selectDefaultBranchRef({
    originHead: "origin/main",
    hasCommit: (ref) => availableRefs.has(ref),
  });

  assert.equal(selected, "origin/staging");
});

test("两条历史无共同祖先时返回 null，而不是抛异常", () => {
  // 真实场景：把仓库推到一个全新远程，或远程被重新初始化。
  // git merge-base 会以非零退出（输出为空）。旧实现按 required 抛异常，
  // 导致 pre-push 钩子整体失败、push 被拦死。这里必须退化成 null 让调用方跑全量。
  const base = resolveComparisonBase({
    base: "origin/main",
    head: "HEAD",
    useMergeBase: true,
    runGitMergeBase: () => "",
  });

  assert.equal(base, null);
});

test("有共同祖先时用 merge-base 的结果", () => {
  const base = resolveComparisonBase({
    base: "origin/main",
    head: "HEAD",
    useMergeBase: true,
    runGitMergeBase: (b, h) => `${b}..${h} => abc123`,
  });

  assert.equal(base, "origin/main..HEAD => abc123");
});

test("useMergeBase 为 false 时直接用 base，不做 merge-base 探测", () => {
  // pre-push stdin / upstream 两条路径给的是可直接比较的 sha，不该再算 merge-base。
  let called = false;
  const base = resolveComparisonBase({
    base: "deadbeef",
    head: "HEAD",
    useMergeBase: false,
    runGitMergeBase: () => {
      called = true;
      return "";
    },
  });

  assert.equal(base, "deadbeef");
  assert.equal(called, false);
});

test("does not force a full unit run based on changed file names", async () => {
  const runnerSource = await readFile(
    new URL("../run-affected-unit-tests.mjs", import.meta.url),
    "utf8",
  );

  assert.doesNotMatch(runnerSource, /isFullRunTrigger/u);
});
