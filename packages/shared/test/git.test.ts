import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/**
 * `packages/shared/src/git.ts` 是纯类型模块：整份文件只有 `export type` 与 `export interface`，
 * 没有 const / function / class / enum，也没有 zod schema 或运行时校验器。
 * 编译后模块不留下任何值，所以这里守两类事实：
 *
 * 1. **运行时边界**：命名空间必须为空。所有导出目前只能用 `import type` 消费；一旦出现与类型
 *    同名的值导出（常量表、校验器），消费方的 `import { X }` 会从编译报错变成合法，语义随之改变。
 * 2. **联合类型的成员集合**：联合编译后不存在，源码是它们唯一的事实来源。这里从源码文本解析
 *    出成员集合再断言集合本身（排序后比较，不依赖缩进与换行），因此重新格式化不会误报，
 *    但增删成员、改大小写、把 kebab-case 写成 camelCase 都会红。
 *
 * 接口的字段形状（必填/可选、可空性、`Extract` 派生字段）属于编译期契约：`packages/shared/tsconfig.json`
 * 只 include `src`，测试文件不参与 `pnpm typecheck`，在这里用类型断言制造「假通过」没有意义。
 */

/**
 * git.ts 里全部 `export type` 的成员集合快照（排序后）。
 * 这些字符串随协议消息、持久化行与 UI 分区流转，改动等于让老数据里的取值无家可归。
 */
const EXPECTED_LITERAL_UNIONS: Readonly<Record<string, readonly string[]>> = {
  GitBranchMutationAction: ["create-and-switch", "switch"],
  GitBranchMutationIssueCode: [
    "branch-already-exists",
    "branch-in-other-worktree",
    "conflicts-present",
    "invalid-branch-name",
    "operation-in-progress",
    "target-branch-not-found",
    "tracked-changes-would-be-overwritten",
    "unknown",
    "untracked-changes-would-be-overwritten",
  ],
  GitChangeKind: ["added", "deleted", "modified", "renamed"],
  GitChangeSectionId: ["branch", "conflicted", "last-turn", "staged", "unstaged", "untracked"],
  GitChangeSourceId: ["branch", "last-turn", "staged", "unstaged"],
  GitCheckpointConflictReason: [
    "content-mismatch",
    "missing-in-worktree",
    "type-mismatch",
    "unexpected-file-in-worktree",
  ],
  GitCheckpointScope: ["workspace"],
  GitCommitGraphRefKind: ["branch", "head", "remote", "tag"],
  GitDiffAvailability: ["binary", "patch", "truncated", "unavailable"],
  GitHeadRefType: ["branch", "detached"],
  GitRepositoryChangeSourceId: ["branch", "staged", "unstaged"],
  GitWorkspaceRepositoryKind: ["linked-worktree", "main-tree", "not-repository"],
  ManagedWorktreeCreationKind: ["fork", "new-task"],
  ManagedWorktreeCreationPhase: ["creating", "failed", "starting-session"],
  ManagedWorktreeErrorCode: [
    "bucket-exhausted",
    "carry-failed",
    "copy-failed",
    "git-failed",
    "git-unavailable",
    "invalid-start-ref",
    "not-managed",
    "not-repository",
    "remove-failed",
    "session-close-failed",
    "session-failed",
    "source-offline",
    "start-ref-missing-subdir",
    "unborn-head",
    "unsupported-agent",
    "worktree-dirty",
    "worktree-in-use",
  ],
  ManagedWorktreeState: ["missing", "ok", "removal-leftover", "source-missing"],
};

/**
 * 结构型联合（判别式对象）不参与字面量快照，但仍必须显式登记：
 * 否则有人把一个字面量联合改写成对象联合，它就悄无声息地退出了检查。
 */
const EXPECTED_STRUCTURAL_UNIONS = [
  "CreateManagedWorktreeResult",
  // B0 #6b：分支对比失败按 code 判别，属结构化联合，不参与字面量快照。
  "GitBranchComparisonFailure",
  "ManagedWorktreeCreationSettlement",
  // worktree 后台删除状态按 status 判别（{ status: "removing" } | { status: "failed"; error }）：
  // 结构型联合，登记在此而不进字面量快照。
  "ManagedWorktreeRemoval",
  "RemoveManagedWorktreeResult",
] as const;

function isStructuralUnion(name: string): boolean {
  return (EXPECTED_STRUCTURAL_UNIONS as readonly string[]).includes(name);
}

const GIT_MODULE_URL = new URL("../src/git.ts", import.meta.url);

let sourceCache: string | null = null;

function readGitModuleSource(): string {
  sourceCache ??= readFileSync(GIT_MODULE_URL, "utf8");
  return sourceCache;
}

/** 从匹配结果里取一个必须存在的分组：分组缺失说明源码结构变了，此时要立刻失败而不是静默跳过。 */
function requiredGroup(match: RegExpMatchArray, group: number): string {
  const value = match[group];
  assert.ok(value !== undefined, `git.ts 解析时的第 ${group} 个正则分组必须命中内容`);
  return value;
}

function collectStringLiterals(body: string): string[] {
  return [...body.matchAll(/"([^"]+)"/g)].map((match) => requiredGroup(match, 1));
}

/**
 * 解析每个 `export type X = ...;` 的成员集合。
 * 普通联合直接取字面量；`Extract<基联合, 字面量>` 按 TypeScript 的语义取交集 ——
 * 「派生别名只允许是基联合的子集」这条关系因此是被算出来的，而不是照着写法抄一遍。
 */
function parseLiteralUnions(source: string): Map<string, string[]> {
  const declarations: Array<{ name: string; body: string }> = [];
  for (const match of source.matchAll(/^export type (\w+) =([\s\S]*?);$/gm)) {
    declarations.push({ name: requiredGroup(match, 1), body: requiredGroup(match, 2) });
  }

  const unions = new Map<string, string[]>();
  for (const { name, body } of declarations) {
    unions.set(name, collectStringLiterals(body));
  }

  for (const { name, body } of declarations) {
    const extract = body.match(/Extract<\s*(\w+)\s*,/);
    if (extract === null) continue;
    const baseName = requiredGroup(extract, 1);
    assert.notEqual(baseName, name, `联合「${name}」不能从自身派生`);
    const baseMembers = unions.get(baseName);
    assert.ok(
      baseMembers !== undefined,
      `派生联合「${name}」的基联合「${baseName}」必须能先被解析到`,
    );
    const picked = new Set(collectStringLiterals(body));
    unions.set(
      name,
      baseMembers.filter((member) => picked.has(member)),
    );
  }

  return unions;
}

function membersOf(unions: Map<string, string[]>, name: string): string[] {
  const members = unions.get(name);
  assert.ok(members !== undefined, `必须能从 git.ts 源码解析出联合「${name}」`);
  return members;
}

/** 取接口字段上的 `Extract<基联合, 字面量>` 派生声明，用来算它最终允许的取值。 */
function parseExtractProperty(
  source: string,
  interfaceName: string,
  propertyName: string,
): { baseName: string; members: string[] } {
  const block = source.match(
    new RegExp(`export interface ${interfaceName}[^{]*[{][\\s\\S]*?\\n[}]`),
  );
  assert.ok(block !== null, `必须能在 git.ts 源码里找到接口「${interfaceName}」`);
  const property = block[0].match(
    new RegExp(`${propertyName}[?]?\\s*:\\s*Extract<\\s*(\\w+)\\s*,([\\s\\S]*?)>;`),
  );
  assert.ok(
    property !== null,
    `接口「${interfaceName}」必须有 Extract 派生字段「${propertyName}」`,
  );
  return {
    baseName: requiredGroup(property, 1),
    members: collectStringLiterals(requiredGroup(property, 2)),
  };
}

/** git.ts 的运行时面：只允许这里逐个登记的常量，其余一切导出必须是纯类型。 */
const EXPECTED_RUNTIME_EXPORTS = [
  "GIT_BINARY_UNAVAILABLE_ERROR",
  "MANAGED_WORKTREE_OUTPUT_LIMIT",
  "MANAGED_WORKTREE_UNSUPPORTED_DEVICE_ERROR",
] as const;

test("主路径：git.ts 的运行时面只有显式登记的常量，其余导出只能用 import type 消费", async () => {
  const namespace = await import("../src/git.js");

  assert.equal(typeof namespace, "object", "模块本身要能加载，并只产出命名空间对象");
  assert.deepEqual(
    Object.keys(namespace).sort(),
    [...EXPECTED_RUNTIME_EXPORTS].sort(),
    "git.ts 的运行时导出必须逐个登记：目前只有 host 截断 worktree 输出用的上限常量",
  );
  assert.equal(
    namespace.MANAGED_WORKTREE_OUTPUT_LIMIT,
    32 * 1024,
    "登记的上限常量必须仍是 32 KiB",
  );
  assert.deepEqual(
    Object.getOwnPropertyNames(namespace).sort(),
    [...EXPECTED_RUNTIME_EXPORTS].sort(),
    "命名空间的自身属性同样只允许登记的常量",
  );
  assert.deepEqual(
    Object.keys(await import("../src/git.js")).sort(),
    [...EXPECTED_RUNTIME_EXPORTS].sort(),
    "重复导入拿到的是同一份命名空间，模块加载没有副作用性的延迟导出",
  );
});

test("边界：源码声明的全部类型名在运行时都不存在，没有值与类型同名", async () => {
  const declaredNames = [
    ...readGitModuleSource().matchAll(/^export (?:type|interface) (\w+)/gm),
  ].map((match) => requiredGroup(match, 1));

  assert.ok(
    declaredNames.length >= 50,
    `git.ts 声明的类型名应成规模，实际只解析到 ${declaredNames.length} 个，说明解析方式已经失效`,
  );
  for (const name of ["GitRepositorySummary", "GitFileChange", "GitRefreshResult"]) {
    assert.ok(
      declaredNames.includes(name),
      `基准：类型「${name}」必须先能从源码里解析出来，否则下面的负例只是空转`,
    );
  }

  const namespace = await import("../src/git.js");
  for (const name of declaredNames) {
    assert.equal(
      Object.hasOwn(namespace, name),
      false,
      `「${name}」是纯类型，运行时不该出现同名值，否则 import { ${name} } 会从编译报错变成静默通过`,
    );
  }
  assert.equal(
    new Set(declaredNames).size,
    declaredNames.length,
    "同一个名字不能既声明为 type 又声明为 interface，那样消费者无法判断拿到的是类型还是值",
  );
});

test("契约快照：字面量联合的成员集合与快照完全一致", () => {
  const unions = parseLiteralUnions(readGitModuleSource());

  assert.ok(
    unions.has("GitChangeSourceId"),
    "基准：至少要能解析出 GitChangeSourceId 的成员，否则整张快照都在空转",
  );
  assert.deepEqual(
    [...unions.keys()].filter((name) => !isStructuralUnion(name)).sort(),
    Object.keys(EXPECTED_LITERAL_UNIONS).sort(),
    "字面量联合的名字集合必须与快照一致：新增或删除联合都要在这里显式登记",
  );
  for (const name of EXPECTED_STRUCTURAL_UNIONS) {
    const declaration = readGitModuleSource().match(
      new RegExp(`^export type ${name} =([\\s\\S]*?);$`, "m"),
    );
    assert.ok(declaration !== null, `结构型联合「${name}」必须还在源码里`);
    assert.match(
      requiredGroup(declaration, 1),
      /\{/u,
      `「${name}」登记为结构型联合，源码里就必须还是对象联合`,
    );
  }

  for (const [name, expected] of Object.entries(EXPECTED_LITERAL_UNIONS)) {
    const members = membersOf(unions, name);
    assert.deepEqual([...members].sort(), [...expected].sort(), `联合「${name}」的成员集合`);
    assert.equal(new Set(members).size, members.length, `联合「${name}」的成员不能重复`);
    assert.ok(members.length > 0, `联合「${name}」不能是空集合`);
    for (const member of members) {
      assert.match(
        member,
        /^[a-z][a-z0-9-]*$/,
        `「${member}」会随协议与持久化数据流转，必须是小写 kebab-case`,
      );
    }
  }
});

test("派生关系：仓库级变更来源排除 last-turn，逐次刷新请求再排除 branch", () => {
  const source = readGitModuleSource();
  const unions = parseLiteralUnions(source);

  const allSources = membersOf(unions, "GitChangeSourceId");
  assert.equal(
    allSources.includes("last-turn"),
    true,
    "基准：last-turn 是合法的变更来源，先确认同结构的合法取值能通过",
  );

  const repositorySources = membersOf(unions, "GitRepositoryChangeSourceId");
  for (const legal of ["unstaged", "staged", "branch"]) {
    assert.equal(repositorySources.includes(legal), true, `基准：仓库级来源包含合法的「${legal}」`);
  }
  assert.equal(
    repositorySources.includes("last-turn"),
    false,
    "逐轮来源不是仓库级来源，GitRepositoryChangeSourceId 不能接受它",
  );
  assert.deepEqual(
    allSources.filter((member) => !repositorySources.includes(member)).sort(),
    ["last-turn"],
    "两个集合的差集必须只有 last-turn：仓库级来源是完整来源去掉逐轮那一项",
  );

  const changesRequest = parseExtractProperty(source, "GitChangesRequest", "sourceId");
  assert.equal(
    changesRequest.baseName,
    "GitRepositoryChangeSourceId",
    "逐次刷新请求的 sourceId 从仓库级来源里再取子集",
  );
  assert.deepEqual(
    [...changesRequest.members].sort(),
    ["staged", "unstaged"],
    "GitChangesRequest 只按未暂存与已暂存两个分区取数",
  );
  assert.equal(repositorySources.includes("branch"), true, "基准：branch 在仓库级来源里合法");
  assert.equal(
    changesRequest.members.includes("branch"),
    false,
    "branch 来源走 branchComparison，不进逐次刷新的 changes 请求",
  );
});

test("负例：别处合法的取值进不了当前联合，大小写与空白变体同样被拒", () => {
  const unions = parseLiteralUnions(readGitModuleSource());

  const cases: ReadonlyArray<readonly [unionName: string, legal: string, rejected: string]> = [
    ["GitChangeSourceId", "unstaged", "untracked"],
    ["GitChangeSourceId", "branch", "conflicted"],
    ["GitChangeSourceId", "staged", "Staged"],
    ["GitChangeSourceId", "staged", "staged "],
    ["GitChangeKind", "modified", "conflicted"],
    ["GitChangeKind", "renamed", "renamed-by-us"],
    ["GitChangeSectionId", "untracked", "detached"],
    ["GitChangeSectionId", "conflicted", "conflict"],
    ["GitHeadRefType", "detached", "workspace"],
    ["GitWorkspaceRepositoryKind", "linked-worktree", "workspace"],
    ["GitWorkspaceRepositoryKind", "main-tree", "detached"],
    ["GitDiffAvailability", "truncated", "modified"],
    ["GitCheckpointScope", "workspace", "main-tree"],
    ["GitCheckpointConflictReason", "type-mismatch", "type mismatch"],
    ["GitBranchMutationAction", "switch", "create"],
    ["GitBranchMutationAction", "create-and-switch", "createAndSwitch"],
    ["GitBranchMutationIssueCode", "conflicts-present", "conflict-present"],
    ["GitBranchMutationIssueCode", "unknown", "Unknown"],
    ["GitCommitGraphRefKind", "tag", "tags"],
  ];

  for (const [unionName, legal, rejected] of cases) {
    const members = membersOf(unions, unionName);
    assert.equal(
      members.includes(legal),
      true,
      `基准：联合「${unionName}」的合法取值「${legal}」必须先能通过，否则这条负例不成立`,
    );
    assert.equal(
      members.includes(rejected),
      false,
      `「${rejected}」不是联合「${unionName}」的成员，必须被拒（判定按整串精确比较，不做 trim 与大小写折叠）`,
    );
  }
});
