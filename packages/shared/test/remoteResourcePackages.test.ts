import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS,
  OPTIONAL_REMOTE_RESOURCE_PACKAGE_IDS,
  REMOTE_RESOURCE_PACKAGE_DEPENDENCIES,
  REMOTE_RESOURCE_PACKAGE_IDS,
  REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS,
  getRemoteResourcePackageDependencies,
  isActiveRemoteResourcePackage,
  isKnownRemoteResourcePackageId,
  isRemoteResourcePackageSelectedAsDependency,
  isRequiredRemoteResourcePackage,
  normalizeRemoteResourcePackageSelection,
  type RemoteResourcePackageId,
  type RemoteResourcePackageSelection,
} from "../src/remoteResourcePackages.js";

/**
 * 远端资源包集合的**分类与选择契约**。
 *
 * 三张 id 表决定远端部署下发什么（deploy.ts 与 SSH 向导都按 normalize 的结果逐个判断），
 * 所以断言不是抽查几个 id，而是钉住：known / active / required / optional 的包含与分区关系、
 * 归一化「不再按历史选择裁剪」的承诺，以及依赖图为空时依赖判定必然为否这一结果。
 */

const asPackageId = (value: string): RemoteResourcePackageId => value as RemoteResourcePackageId;

test("三张 id 表的关系：active 与 required 都是 known 的子集，required 又是 active 的子集", () => {
  const known = new Set<string>(REMOTE_RESOURCE_PACKAGE_IDS);
  assert.equal(known.size, REMOTE_RESOURCE_PACKAGE_IDS.length, "known 表本身不得有重复 id");

  for (const id of ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.ok(known.has(id), `active 里出现未登记 id：${id}`);
  }
  for (const id of REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.ok(known.has(id), `required 里出现未登记 id：${id}`);
    assert.equal(isActiveRemoteResourcePackage(id), true, `required 必须是 active：${id}`);
  }
});

test("当前 active 集覆盖全部 known id，required 恰为前两项", () => {
  assert.deepEqual([...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS], [...REMOTE_RESOURCE_PACKAGE_IDS]);
  assert.deepEqual([...REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS], ["server-bundle", "node-runtime"]);
  assert.deepEqual(
    [...REMOTE_RESOURCE_PACKAGE_IDS],
    ["server-bundle", "node-runtime", "node-pty", "glm", "bfs", "ripgrep", "ugrep"],
  );
});

test("optional 是 required 在 active 里的补集，且不重复", () => {
  assert.deepEqual(OPTIONAL_REMOTE_RESOURCE_PACKAGE_IDS, [
    "node-pty",
    "glm",
    "bfs",
    "ripgrep",
    "ugrep",
  ]);

  const partitioned = [
    ...REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS,
    ...OPTIONAL_REMOTE_RESOURCE_PACKAGE_IDS,
  ];
  assert.equal(partitioned.length, new Set(partitioned).size, "required 与 optional 不得重叠");
  assert.deepEqual([...partitioned].sort(), [...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS].sort());
});

test("归一化主路径：保存过的合法选择不再裁剪部署范围，结果始终是完整 active 集", () => {
  const normalized = normalizeRemoteResourcePackageSelection({ selectedPackageIds: ["bfs"] });
  assert.deepEqual(normalized, [...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS]);
  assert.equal(normalized.length, new Set(normalized).size, "同一资源包不得下发两次");
});

test("归一化边界：未传选择、null、空对象、空数组都不得让结果少项（required 永不缺席）", () => {
  const emptyishSelections: (RemoteResourcePackageSelection | null | undefined)[] = [
    undefined,
    null,
    {},
    { selectedPackageIds: [] },
  ];

  for (const selection of emptyishSelections) {
    const normalized = normalizeRemoteResourcePackageSelection(selection);
    assert.deepEqual(normalized, [...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS]);
    for (const requiredId of REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS) {
      assert.ok(normalized.includes(requiredId), `required 缺失：${requiredId}`);
    }
  }
});

test("归一化不校验输入：未知 id 既不会被采纳，也不会挤掉 active 集", () => {
  const normalized = normalizeRemoteResourcePackageSelection({
    selectedPackageIds: ["not-a-real-package", "server-bundle", "BFS"],
  });

  assert.deepEqual(normalized, [...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS]);
  assert.equal(normalized.includes(asPackageId("not-a-real-package")), false);
  assert.equal(normalized.includes(asPackageId("BFS")), false);
});

test("归一化返回的是新数组：调用方改写结果不会污染后续调用与 active 常量", () => {
  const first = normalizeRemoteResourcePackageSelection();
  const second = normalizeRemoteResourcePackageSelection();
  assert.notEqual(first, second);

  first.length = 0;
  assert.deepEqual(normalizeRemoteResourcePackageSelection(), [
    ...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS,
  ]);
});

test("isKnownRemoteResourcePackageId：全部登记 id（字符串形式）为真，大小写、空白与原型键一律为假", () => {
  for (const id of REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.equal(isKnownRemoteResourcePackageId(id), true, id);
  }

  for (const raw of [
    "BFS",
    "Bfs",
    " bfs",
    "bfs ",
    "",
    "not-a-real-package",
    "__proto__",
    "constructor",
    "hasOwnProperty",
    "toString",
    "ripgrep2",
  ]) {
    assert.equal(isKnownRemoteResourcePackageId(raw), false, raw);
  }
});

test("isActiveRemoteResourcePackage：known 全集均为 active，未登记 id 为假", () => {
  for (const id of REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.equal(isActiveRemoteResourcePackage(id), true, id);
  }
  assert.equal(isActiveRemoteResourcePackage(asPackageId("not-a-real-package")), false);
  assert.equal(isActiveRemoteResourcePackage(asPackageId("BFS")), false);
});

test("isRequiredRemoteResourcePackage：恰为 required 两项为真，optional 全部为假", () => {
  for (const id of REQUIRED_REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.equal(isRequiredRemoteResourcePackage(id), true, id);
  }
  for (const id of OPTIONAL_REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.equal(isRequiredRemoteResourcePackage(id), false, id);
  }
});

test("依赖图基线：依赖表为空，任何 known id 都查不到依赖", () => {
  assert.deepEqual(Object.keys(REMOTE_RESOURCE_PACKAGE_DEPENDENCIES), []);
  for (const id of REMOTE_RESOURCE_PACKAGE_IDS) {
    assert.deepEqual(getRemoteResourcePackageDependencies(id), [], id);
  }
});

test("依赖判定：依赖图为空，因此包「被当作依赖选中」在任何组合下都不成立", () => {
  // 上一条已证明依赖表为空，所以这里的 false 来自空图而不是别的原因。
  // 若将来往依赖表里填条目，这条会失败——那正是需要重新审查依赖语义的信号。
  assert.equal(isRemoteResourcePackageSelectedAsDependency("bfs", ["glm", "bfs"]), false);
  assert.equal(isRemoteResourcePackageSelectedAsDependency("server-bundle", []), false);
  assert.equal(
    isRemoteResourcePackageSelectedAsDependency("glm", [...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS]),
    false,
  );
  assert.equal(
    isRemoteResourcePackageSelectedAsDependency(asPackageId("not-a-real-package"), [
      ...ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS,
    ]),
    false,
  );
});
