import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGitBranchAutoCommitMessage,
  buildGitBranchCommitPreviewFiles,
  getGitBranchCommitTotals,
  getGitDirtyFileCount,
  getPrimaryGitBranchIssue,
  isGitBranchCommitAssistIssue,
  matchesGitBranchSearch,
  resolveGitBranchIssueMessageId,
  resolveGitBranchSuccessMessageId,
  resolveGitBranchTriggerLabel,
  selectGitBranchAffectedFiles,
  summarizeGitBranchIssuePaths,
} from "../src/git-branch-switcher/display.js";

/**
 * 分支切换器的展示层纯函数（`packages/ui/src/git-branch-switcher/display.ts`）。
 *
 * 这些函数决定用户**看到什么**：触发器上的分支名、搜索命中、错误文案键、
 * 提交卡片里的文件与增删行数。它们没有别的调用方兜底，所以这里按
 * 「输入 → 输出」把契约钉住，重点盯三处容易回归的地方：
 * 1. 同一文件同时出现在 staged / unstaged 时**必须聚合成一条**并累加行数；
 * 2. 负例（null / 空串 / 未知名）必须返回约定的空值，而不是抛错或返回 undefined；
 * 3. 空白（trim 后为空）统一按「没有值」处理。
 *
 * 断言顺序遵循「先证明同结构的合法输入能通过，再证明非法输入被拒绝」，
 * 避免负例因为别的原因假通过。
 */

type FixtureFileChange = {
  path: string;
  repoRelativePath: string;
  workspaceRelativePath: string;
  kind: "modified" | "added" | "deleted" | "renamed";
  section: "staged" | "unstaged" | "untracked" | "conflicted" | "branch" | "last-turn";
  added: number;
  removed: number;
  isStaged: boolean;
  isUntracked: boolean;
  isConflicted: boolean;
};

/** 形状对齐 services/git 的 buildFileChange：path 绝对，另两个是仓库内 / 工作区内相对路径。 */
function fileChange(
  repoRelativePath: string,
  overrides: Partial<FixtureFileChange> = {},
): FixtureFileChange {
  const workspaceRelativePath = overrides.workspaceRelativePath ?? repoRelativePath;
  return {
    path: `/repo/${repoRelativePath}`,
    repoRelativePath,
    workspaceRelativePath,
    kind: "modified",
    section: "unstaged",
    added: 1,
    removed: 0,
    isStaged: false,
    isUntracked: false,
    isConflicted: false,
    ...overrides,
  };
}

test("脏文件计数：按路径去重，staged 与 unstaged 同路径只算一次", () => {
  assert.equal(
    getGitDirtyFileCount({
      unstaged: { sections: [{ changes: [{ path: "/repo/a.ts" }, { path: "/repo/b.ts" }] }] },
      staged: { sections: [{ changes: [{ path: "/repo/a.ts" }, { path: "/repo/c.ts" }] }] },
    }),
    3,
  );

  // 同一个 dataset 的多个 section 之间同样去重。
  assert.equal(
    getGitDirtyFileCount({
      unstaged: { sections: [{ changes: [{ path: "/repo/a.ts" }] }] },
      staged: {
        sections: [{ changes: [{ path: "/repo/a.ts" }] }, { changes: [{ path: "/repo/a.ts" }] }],
      },
    }),
    1,
  );
});

test("脏文件计数边界：没有 section、没有 change 都是 0", () => {
  assert.equal(getGitDirtyFileCount({ unstaged: { sections: [] }, staged: { sections: [] } }), 0);
  assert.equal(
    getGitDirtyFileCount({ unstaged: { sections: [{ changes: [] }] }, staged: { sections: [] } }),
    0,
  );
});

test("脏文件计数：不做路径规范化，同一文件的不同写法算两条", () => {
  // 这是有意写下来的当前行为：函数只认字符串本身，等价路径由上游统一提供。
  assert.equal(
    getGitDirtyFileCount({
      unstaged: { sections: [{ changes: [{ path: "./a.ts" }] }] },
      staged: { sections: [{ changes: [{ path: "a.ts" }] }] },
    }),
    2,
  );
});

test("触发器标签：branch 状态优先展示分支名，并去掉两端空白", () => {
  const options = {
    headRefType: "branch" as const,
    currentBranchName: "feature/login",
    detachedLabel: "游离 HEAD",
    fallbackLabel: "未知分支",
  };

  assert.equal(resolveGitBranchTriggerLabel(options), "feature/login");
  assert.equal(
    resolveGitBranchTriggerLabel({ ...options, currentBranchName: "  feature/login  " }),
    "feature/login",
  );
});

test("触发器标签：detached 状态用游离标签，哪怕上游仍带着分支名", () => {
  assert.equal(
    resolveGitBranchTriggerLabel({
      headRefType: "detached",
      currentBranchName: "feature/login",
      detachedLabel: "游离 HEAD",
      fallbackLabel: "未知分支",
    }),
    "游离 HEAD",
  );
});

test("触发器标签负例：没有分支名或只有空白时回退，不返回空串", () => {
  const options = {
    headRefType: "branch" as const,
    currentBranchName: null,
    detachedLabel: "游离 HEAD",
    fallbackLabel: "未知分支",
  };

  assert.equal(resolveGitBranchTriggerLabel(options), "未知分支");
  assert.equal(resolveGitBranchTriggerLabel({ ...options, currentBranchName: "   " }), "未知分支");
});

test("分支搜索：空搜索匹配全部，非空搜索忽略大小写与两端空白", () => {
  assert.equal(matchesGitBranchSearch("feature/login", ""), true);
  assert.equal(matchesGitBranchSearch("feature/login", "   "), true);

  assert.equal(matchesGitBranchSearch("feature/login", "LOGIN"), true);
  assert.equal(matchesGitBranchSearch("  Feature/Login  ", " login "), true);
  assert.equal(matchesGitBranchSearch("登录/特性开关", "特性"), true);
});

test("分支搜索负例：不包含搜索词返回 false，空白分支名不会被空搜索以外的词命中", () => {
  assert.equal(matchesGitBranchSearch("feature/login", "release"), false);
  assert.equal(matchesGitBranchSearch("   ", "login"), false);
});

test("主问题：取 issues 里的第一条，数组为空时返回 null", () => {
  const first = { code: "conflicts-present" as const, message: "存在冲突" };
  const second = { code: "unknown" as const, message: "未知" };

  assert.equal(getPrimaryGitBranchIssue([first, second]), first);
  assert.equal(getPrimaryGitBranchIssue([]), null);
});

test("提交协助类问题：只有两类覆盖类问题算可协助，其余不算", () => {
  assert.equal(isGitBranchCommitAssistIssue("tracked-changes-would-be-overwritten"), true);
  assert.equal(isGitBranchCommitAssistIssue("untracked-changes-would-be-overwritten"), true);

  assert.equal(isGitBranchCommitAssistIssue("conflicts-present"), false);
  assert.equal(isGitBranchCommitAssistIssue("unknown"), false);
  assert.equal(isGitBranchCommitAssistIssue(undefined), false);
});

test("问题文案键：八种已知 code 各自映射到唯一文案，未知 code 与 null 返回 null", () => {
  const expected = {
    "invalid-branch-name": "git.branchSwitcher.error.invalidBranchName",
    "branch-already-exists": "git.branchSwitcher.error.branchAlreadyExists",
    "target-branch-not-found": "git.branchSwitcher.error.targetBranchNotFound",
    "tracked-changes-would-be-overwritten": "git.branchSwitcher.error.trackedOverwrite",
    "untracked-changes-would-be-overwritten": "git.branchSwitcher.error.untrackedOverwrite",
    "conflicts-present": "git.branchSwitcher.error.conflictsPresent",
    "operation-in-progress": "git.branchSwitcher.error.operationInProgress",
    "branch-in-other-worktree": "git.branchSwitcher.error.branchInOtherWorktree",
  } as const;
  const codes = Object.keys(expected) as Array<keyof typeof expected>;
  assert.equal(codes.length, 8);

  const messageIds = codes.map((code) => resolveGitBranchIssueMessageId({ code, message: "详情" }));
  for (const [index, code] of codes.entries()) {
    assert.equal(messageIds[index], expected[code]);
  }
  // 不同 code 不得共用文案，否则用户看到的错误说明会和实际情况对不上。
  assert.equal(new Set(messageIds).size, codes.length);

  // 负例：mapping 覆盖了上面 8 个 code，剩下的 "unknown" 必须落进 default 分支。
  assert.equal(resolveGitBranchIssueMessageId({ code: "unknown", message: "详情" }), null);
  assert.equal(resolveGitBranchIssueMessageId(null), null);
});

test("成功提示键：确实切换后按「新建」与「纯切换」分流", () => {
  assert.equal(
    resolveGitBranchSuccessMessageId({ action: "switch", created: false, didChange: true }),
    "git.branchSwitcher.toast.switchSuccess",
  );
  assert.equal(
    resolveGitBranchSuccessMessageId({ action: "switch", created: true, didChange: true }),
    "git.branchSwitcher.toast.createSuccess",
  );
  assert.equal(
    resolveGitBranchSuccessMessageId({
      action: "create-and-switch",
      created: false,
      didChange: true,
    }),
    "git.branchSwitcher.toast.createSuccess",
  );
});

test("成功提示键负例：didChange 为 false 时不出提示，即使标记了新建", () => {
  assert.equal(
    resolveGitBranchSuccessMessageId({ action: "switch", created: false, didChange: false }),
    null,
  );
  // 注意：didChange 的守卫在最前面，created / action 再乐观也压不过它。
  assert.equal(
    resolveGitBranchSuccessMessageId({
      action: "create-and-switch",
      created: true,
      didChange: false,
    }),
    null,
  );
});

test("问题路径摘要：默认只显示两条，其余折叠成剩余数量", () => {
  assert.deepEqual(summarizeGitBranchIssuePaths(["src/a.ts", "src/b.ts", "src/c.ts"]), {
    visiblePaths: ["src/a.ts", "src/b.ts"],
    remainingCount: 1,
  });
  assert.deepEqual(summarizeGitBranchIssuePaths(["src/a.ts", "src/b.ts"]), {
    visiblePaths: ["src/a.ts", "src/b.ts"],
    remainingCount: 0,
  });
});

test("问题路径摘要边界：limit 为 0 时全部折叠，limit 超过条数时剩余为 0", () => {
  assert.deepEqual(summarizeGitBranchIssuePaths(["src/a.ts", "src/b.ts"], 0), {
    visiblePaths: [],
    remainingCount: 2,
  });
  assert.deepEqual(summarizeGitBranchIssuePaths(["src/a.ts"], 99), {
    visiblePaths: ["src/a.ts"],
    remainingCount: 0,
  });
});

test("问题路径摘要：空值与纯空白路径被过滤，且不计入剩余数量", () => {
  assert.deepEqual(summarizeGitBranchIssuePaths(undefined), {
    visiblePaths: [],
    remainingCount: 0,
  });
  assert.deepEqual(summarizeGitBranchIssuePaths(["", "   "]), {
    visiblePaths: [],
    remainingCount: 0,
  });
  assert.deepEqual(summarizeGitBranchIssuePaths(["", "src/a.ts", "  "]), {
    visiblePaths: ["src/a.ts"],
    remainingCount: 0,
  });
});

test("提交预览：单条变更原样透出各字段", () => {
  const [file] = buildGitBranchCommitPreviewFiles([
    fileChange("src/a.ts", {
      kind: "added",
      added: 5,
      removed: 2,
      section: "untracked",
      isUntracked: true,
    }),
  ]);

  assert.deepEqual(file, {
    stagePath: "/repo/src/a.ts",
    repoRelativePath: "src/a.ts",
    workspaceRelativePath: "src/a.ts",
    kind: "added",
    added: 5,
    removed: 2,
  });
});

test("提交预览：同一仓库路径（staged + unstaged）聚合成一条并累加增删行数", () => {
  const preview = buildGitBranchCommitPreviewFiles([
    fileChange("src/a.ts", { kind: "added", added: 5, removed: 2 }),
    fileChange("src/a.ts", {
      kind: "added",
      added: 4,
      removed: 0,
      section: "staged",
      isStaged: true,
      path: "/repo/src/a.ts",
    }),
    fileChange("src/b.ts", { kind: "modified", added: 3, removed: 1 }),
  ]);

  assert.deepEqual(preview, [
    {
      stagePath: "/repo/src/a.ts",
      repoRelativePath: "src/a.ts",
      workspaceRelativePath: "src/a.ts",
      kind: "added",
      added: 9,
      removed: 2,
    },
    {
      stagePath: "/repo/src/b.ts",
      repoRelativePath: "src/b.ts",
      workspaceRelativePath: "src/b.ts",
      kind: "modified",
      added: 3,
      removed: 1,
    },
  ]);
});

test("提交预览：kind 相同时保留原值，不同时降级为 modified", () => {
  assert.equal(
    buildGitBranchCommitPreviewFiles([
      fileChange("src/same.ts", { kind: "renamed" }),
      fileChange("src/same.ts", { kind: "renamed", section: "staged", isStaged: true }),
    ])[0]?.kind,
    "renamed",
  );

  assert.equal(
    buildGitBranchCommitPreviewFiles([
      fileChange("src/mixed.ts", { kind: "added" }),
      fileChange("src/mixed.ts", { kind: "deleted", section: "staged", isStaged: true }),
    ])[0]?.kind,
    "modified",
  );
  // 降级是单向的：第三次出现即使 kind 与首次相同，也保持在 modified。
  assert.equal(
    buildGitBranchCommitPreviewFiles([
      fileChange("src/mixed.ts", { kind: "added" }),
      fileChange("src/mixed.ts", { kind: "deleted" }),
      fileChange("src/mixed.ts", { kind: "added" }),
    ])[0]?.kind,
    "modified",
  );
});

test("提交预览不变量：按仓库相对路径升序，且不修改入参", () => {
  const changes = [
    fileChange("src/c.ts", { added: 3 }),
    fileChange("src/a.ts", { added: 1 }),
    fileChange("src/b.ts", { added: 2 }),
  ];
  const snapshot = structuredClone(changes);

  assert.deepEqual(
    buildGitBranchCommitPreviewFiles(changes).map((file) => file.repoRelativePath),
    ["src/a.ts", "src/b.ts", "src/c.ts"],
  );
  assert.deepEqual(changes, snapshot);

  // 空输入返回新数组，不是复用的固定引用。
  assert.deepEqual(buildGitBranchCommitPreviewFiles([]), []);
});

test("提交汇总：文件数与增删行数求和，空输入全为 0", () => {
  assert.deepEqual(
    getGitBranchCommitTotals([
      {
        stagePath: "/repo/src/a.ts",
        repoRelativePath: "src/a.ts",
        workspaceRelativePath: "src/a.ts",
        kind: "modified",
        added: 2,
        removed: 1,
      },
      {
        stagePath: "/repo/src/b.ts",
        repoRelativePath: "src/b.ts",
        workspaceRelativePath: "src/b.ts",
        kind: "deleted",
        added: 0,
        removed: 7,
      },
    ]),
    { fileCount: 2, totalAdded: 2, totalRemoved: 8 },
  );

  assert.deepEqual(getGitBranchCommitTotals([]), {
    fileCount: 0,
    totalAdded: 0,
    totalRemoved: 0,
  });
});

test("受影响文件：顺序跟随 issuePaths（而非文件列表顺序），命中时复用原对象", () => {
  const a = {
    stagePath: "/repo/src/a.ts",
    repoRelativePath: "src/a.ts",
    workspaceRelativePath: "src/a.ts",
    kind: "modified" as const,
    added: 1,
    removed: 1,
  };
  const b = {
    stagePath: "/repo/src/b.ts",
    repoRelativePath: "src/b.ts",
    workspaceRelativePath: "src/b.ts",
    kind: "modified" as const,
    added: 2,
    removed: 2,
  };

  const selected = selectGitBranchAffectedFiles({
    files: [a, b],
    issuePaths: ["src/b.ts", "src/a.ts"],
  });

  assert.deepEqual(
    selected.map((file) => file.repoRelativePath),
    ["src/b.ts", "src/a.ts"],
  );
  assert.equal(selected[0], b);
  assert.equal(selected[1], a);
});

test("受影响文件：预览里查不到的路径补一条零行数的占位记录，不丢路径", () => {
  const known = {
    stagePath: "/repo/src/a.ts",
    repoRelativePath: "src/a.ts",
    workspaceRelativePath: "src/a.ts",
    kind: "modified" as const,
    added: 1,
    removed: 1,
  };

  // 先证明合法基准：能查到时就是原对象。
  assert.deepEqual(selectGitBranchAffectedFiles({ files: [known], issuePaths: ["src/a.ts"] }), [
    known,
  ]);

  // 再证明查不到时降级为占位，而不是返回 undefined 或跳过。
  assert.deepEqual(selectGitBranchAffectedFiles({ files: [known], issuePaths: ["ghost.ts"] }), [
    {
      stagePath: "ghost.ts",
      repoRelativePath: "ghost.ts",
      workspaceRelativePath: "ghost.ts",
      kind: "modified",
      added: 0,
      removed: 0,
    },
  ]);
});

test("受影响文件：issuePaths 缺失或全为空白时返回空数组，并为每条问题保留顺序", () => {
  const known = {
    stagePath: "/repo/src/a.ts",
    repoRelativePath: "src/a.ts",
    workspaceRelativePath: "src/a.ts",
    kind: "modified" as const,
    added: 1,
    removed: 1,
  };

  assert.deepEqual(selectGitBranchAffectedFiles({ files: [known], issuePaths: undefined }), []);
  assert.deepEqual(selectGitBranchAffectedFiles({ files: [known], issuePaths: [] }), []);
  assert.deepEqual(selectGitBranchAffectedFiles({ files: [known], issuePaths: ["", "  "] }), []);

  // 空路径只是被过滤，不影响其余条目的相对顺序。
  assert.deepEqual(
    selectGitBranchAffectedFiles({
      files: [],
      issuePaths: ["", "src/z.ts", "src/a.ts"],
    }).map((file) => file.repoRelativePath),
    ["src/z.ts", "src/a.ts"],
  );
});

test("自动提交信息：带上目标分支名，并去掉两端空白", () => {
  assert.equal(
    buildGitBranchAutoCommitMessage("feature/login"),
    "chore: checkpoint before switching to feature/login",
  );
  assert.equal(
    buildGitBranchAutoCommitMessage("  feature/login  "),
    "chore: checkpoint before switching to feature/login",
  );
});

test("自动提交信息边界：没有目标分支名时用不带分支的通用文案", () => {
  assert.equal(buildGitBranchAutoCommitMessage(""), "chore: checkpoint before switching branches");
  assert.equal(
    buildGitBranchAutoCommitMessage("   "),
    "chore: checkpoint before switching branches",
  );
});
