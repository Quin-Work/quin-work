import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_E2E_FS_FAULTS_ALLOW_ENV,
  QUIN_E2E_FS_FAULTS_ENV,
  createFsFaultInjector,
  getProcessFsFaultInjector,
  isInjectedFsFaultError,
  maybeThrowInjectedFsFault,
  parseFsFaultRulesFromEnvValue,
  resetProcessFsFaultInjectorForTests,
  setFsFaultInjectorForTests,
} from "../src/fs/fsFaultInjection.js";

/**
 * E2E 文件系统故障注入（fsFaultInjection）。
 *
 * 契约有四点：
 * - **同步抛出**：`maybeThrow` 直接 throw，调用方不 await、不 catch 也能终止流程；
 * - **可识别**：注入故障必须能被 `isInjectedFsFaultError` 与真实 IO 错误区分开——atomicFileUtils
 *   靠这个判定决定 rename 失败是否重试，判错会把一次注入变成多次写入；
 * - **配额记账**：`maxMatches` 决定同一条规则放行几次，未命中的调用不消耗配额；
 * - **环境门禁**：生产环境残留 `QUIN_E2E_FS_FAULTS` 不得影响真实读写。
 */

const WINDOWS_PATH = "C:\\app\\config\\settings\\x.json";

const FAULT_ENV_KEYS = [QUIN_E2E_FS_FAULTS_ENV, QUIN_E2E_FS_FAULTS_ALLOW_ENV, "QUIN_ENV"] as const;
type FaultEnvKey = (typeof FAULT_ENV_KEYS)[number];

function withFaultEnv(values: Partial<Record<FaultEnvKey, string>>, run: () => void): void {
  const saved = FAULT_ENV_KEYS.map((key) => [key, process.env[key]] as const);
  for (const key of FAULT_ENV_KEYS) {
    const next = values[key];
    if (next === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = next;
    }
  }
  resetProcessFsFaultInjectorForTests();
  try {
    run();
  } finally {
    for (const [key, previous] of saved) {
      if (previous === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous;
      }
    }
    resetProcessFsFaultInjectorForTests();
  }
}

function thrownBy(run: () => void): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return assert.fail("预期抛出注入故障，但调用正常返回");
}

function thrownFault(run: () => void): {
  code?: string;
  path?: string;
  syscall?: string;
  id: string;
} {
  const error = thrownBy(run);
  assert.ok(isInjectedFsFaultError(error), "抛出的异常应被识别为注入故障");
  return { code: error.code, id: error.quinFsFaultId, path: error.path, syscall: error.syscall };
}

test("主路径：没有规则时注入器关闭，调用是安全的空操作", () => {
  const injector = createFsFaultInjector();

  assert.equal(injector.isEnabled(), false);
  assert.doesNotThrow(() => injector.maybeThrow({ operation: "readFile", path: "/data/a.json" }));
  assert.deepEqual(injector.getHits(), []);
});

test("主路径：命中时抛出携带 code、path、syscall 与故障 id 的错误", () => {
  const injector = createFsFaultInjector([{ id: "rule-1", code: "EACCES" }]);

  assert.equal(injector.isEnabled(), true);
  const error = thrownBy(() =>
    injector.maybeThrow({ operation: "readFile", path: "/data/a.json" }),
  );

  assert.ok(isInjectedFsFaultError(error));
  assert.equal(error instanceof Error, true);
  assert.equal(error.code, "EACCES");
  assert.equal(error.path, "/data/a.json");
  assert.equal(error.syscall, "readFile");
  assert.equal(error.quinFsFaultId, "rule-1");
  assert.equal(error.message, "Injected fs fault EACCES for readFile: /data/a.json");
});

test("主路径：自定义 message 覆盖默认文案，code 等字段仍照常带上", () => {
  const injector = createFsFaultInjector([{ id: "rule-msg", code: "EPERM", message: "磁盘只读" }]);

  const error = thrownBy(() => injector.maybeThrow({ operation: "rename", path: "/data/a.json" }));

  assert.ok(isInjectedFsFaultError(error));
  assert.equal(error.message, "磁盘只读");
  assert.equal(error.code, "EPERM");
  assert.equal(error.path, "/data/a.json");
  assert.equal(error.syscall, "rename");
});

test("主路径：命中记录按调用顺序累积，matchIndex 是规则自身的第几次命中", () => {
  const injector = createFsFaultInjector([
    { id: "rule-hit", code: "EBUSY", maxMatches: 0, pathIncludes: "hot" },
  ]);

  thrownFault(() => injector.maybeThrow({ operation: "open", path: "/hot/1" }));
  thrownFault(() => injector.maybeThrow({ operation: "stat", path: "/hot/2" }));

  const hits = injector.getHits();
  assert.deepEqual(
    hits.map((hit) => [hit.id, hit.code, hit.operation, hit.path, hit.matchIndex]),
    [
      ["rule-hit", "EBUSY", "open", "/hot/1", 1],
      ["rule-hit", "EBUSY", "stat", "/hot/2", 2],
    ],
  );
  assert.match(hits[0]?.matchedAt ?? "", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  // getHits 返回快照副本，调用方持有它不会让后续命中改写已读到的视图。
  assert.notEqual(injector.getHits(), injector.getHits());
  assert.deepEqual(injector.getHits(), hits);
});

test("边界：operations 省略即拦截任意操作", () => {
  const injector = createFsFaultInjector([{ id: "rule-any", code: "ENOSPC", maxMatches: 0 }]);

  for (const operation of ["mkdir", "readdir", "sqliteOpen", "createWriteStream"] as const) {
    const fault = thrownFault(() => injector.maybeThrow({ operation, path: "/data/a" }));
    assert.equal(fault.syscall, operation);
  }
  assert.equal(injector.getHits().length, 4);
});

test("边界：maxMatches 省略即只放行一次", () => {
  const injector = createFsFaultInjector([{ id: "rule-once", code: "ENOSPC" }]);

  assert.equal(
    thrownFault(() => injector.maybeThrow({ operation: "mkdir", path: "/data/a" })).id,
    "rule-once",
  );
  // 首次命中已用掉默认的那一次配额，之后同规则不再拦截。
  assert.doesNotThrow(() => injector.maybeThrow({ operation: "mkdir", path: "/data/a" }));
  assert.equal(injector.getHits().length, 1);
});

test("边界：maxMatches 为 0 表示不限次数，而不是永不命中", () => {
  const injector = createFsFaultInjector([{ id: "rule-always", code: "ETIMEDOUT", maxMatches: 0 }]);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    assert.equal(
      thrownFault(() => injector.maybeThrow({ operation: "writeFile", path: "/f" })).id,
      "rule-always",
    );
  }
  assert.deepEqual(
    injector.getHits().map((hit) => hit.matchIndex),
    [1, 2, 3],
  );
});

test("边界：默认配额耗尽后由后续规则接管，全部耗尽则静默放行", () => {
  const injector = createFsFaultInjector([
    { id: "rule-first", code: "E1", pathIncludes: "shared" },
    { id: "rule-second", code: "E2", pathIncludes: "shared" },
  ]);

  assert.equal(
    thrownFault(() => injector.maybeThrow({ operation: "open", path: "/shared/f" })).id,
    "rule-first",
  );
  assert.equal(
    thrownFault(() => injector.maybeThrow({ operation: "open", path: "/shared/f" })).id,
    "rule-second",
  );
  assert.doesNotThrow(() => injector.maybeThrow({ operation: "open", path: "/shared/f" }));
  assert.deepEqual(
    injector.getHits().map((hit) => [hit.id, hit.matchIndex]),
    [
      ["rule-first", 1],
      ["rule-second", 1],
    ],
  );
});

test("边界：reset 清空命中记录并恢复每条规则的配额", () => {
  const injector = createFsFaultInjector([{ id: "rule-reset", code: "EIO" }]);

  thrownFault(() => injector.maybeThrow({ operation: "open", path: "/f" }));
  assert.equal(injector.getHits().length, 1);

  injector.reset();

  assert.deepEqual(injector.getHits(), []);
  assert.equal(
    thrownFault(() => injector.maybeThrow({ operation: "open", path: "/f" })).id,
    "rule-reset",
  );
  assert.deepEqual(
    injector.getHits().map((hit) => hit.matchIndex),
    [1],
  );
});

test("边界：操作或路径不符的调用不消耗配额", () => {
  const byOperation = createFsFaultInjector([
    { id: "rule-op", code: "EOP", operations: ["readFile"] },
  ]);
  assert.doesNotThrow(() => byOperation.maybeThrow({ operation: "writeFile", path: "/f" }));
  assert.equal(
    thrownFault(() => byOperation.maybeThrow({ operation: "readFile", path: "/f" })).id,
    "rule-op",
  );

  const byPath = createFsFaultInjector([
    { id: "rule-path", code: "EPATH", pathIncludes: "needle" },
  ]);
  assert.doesNotThrow(() => byPath.maybeThrow({ operation: "open", path: "/other" }));
  assert.equal(
    thrownFault(() => byPath.maybeThrow({ operation: "open", path: "/needle/f" })).id,
    "rule-path",
  );
});

test("边界：pathIncludes 与 pathEndsWith 先归一化分隔符再匹配，命中记录保留原始路径", () => {
  const injector = createFsFaultInjector([
    { id: "rule-includes", code: "EINC", pathIncludes: "config\\settings" },
  ]);

  // 规则里写反斜杠、调用方给反斜杠路径，两侧归一化后应命中。
  assert.equal(
    thrownFault(() => injector.maybeThrow({ operation: "readFile", path: WINDOWS_PATH })).id,
    "rule-includes",
  );
  assert.equal(injector.getHits()[0]?.path, WINDOWS_PATH);

  const endsWith = createFsFaultInjector([
    { id: "rule-ends", code: "EEND", pathEndsWith: "\\settings\\x.json" },
  ]);
  assert.equal(
    thrownFault(() => endsWith.maybeThrow({ operation: "readFile", path: WINDOWS_PATH })).id,
    "rule-ends",
  );
  assert.doesNotThrow(() =>
    endsWith.maybeThrow({ operation: "readFile", path: "C:\\app\\settings\\y.json" }),
  );
});

test("边界：pathRegex 作用在归一化后的路径上", () => {
  const forwardSlash = createFsFaultInjector([
    { id: "rule-regex", code: "EREGEX", pathRegex: "settings/x\\.json$" },
  ]);
  assert.equal(
    thrownFault(() => forwardSlash.maybeThrow({ operation: "readFile", path: WINDOWS_PATH })).id,
    "rule-regex",
  );

  // 反过来，按原始反斜杠写的正则匹配不到任何东西，因为被测路径已被统一成正斜杠。
  const backslash = createFsFaultInjector([
    { id: "rule-backslash", code: "EBACK", pathRegex: "settings\\\\x" },
  ]);
  assert.doesNotThrow(() => backslash.maybeThrow({ operation: "readFile", path: WINDOWS_PATH }));
});

test("边界：isInjectedFsFaultError 只认结构化标记，真实 IO 错误不被误判", () => {
  assert.equal(isInjectedFsFaultError(undefined), false);
  assert.equal(isInjectedFsFaultError(null), false);
  assert.equal(isInjectedFsFaultError("quinFsFaultId"), false);
  assert.equal(isInjectedFsFaultError({ quinFsFaultId: 1 }), false);
  assert.equal(isInjectedFsFaultError({ quinFsFaultId: "x" }), true);

  // 真实 rename 失败同样带 code/path/syscall，但必须与注入故障区分开（否则会被当成可重试错误反复重试）。
  const realError = Object.assign(new Error("real rename failed"), {
    code: "EPERM",
    path: "/data/a.json",
    syscall: "rename",
  });
  assert.equal(isInjectedFsFaultError(realError), false);

  const injected = createFsFaultInjector([{ id: "rule-id", code: "EPERM" }]);
  const error = thrownBy(() => injected.maybeThrow({ operation: "rename", path: "/data/a.json" }));
  assert.equal(isInjectedFsFaultError(error), true);
});

test("负例：非法规则在创建注入器时被拒绝，合法的同结构样本先跑通", () => {
  // 基准：三个路径条件与 operations 同时出现时是合法的，且 AND 语义能命中。
  const baseline = createFsFaultInjector([
    {
      id: "rule-baseline",
      code: "ENOENT",
      maxMatches: 2,
      operations: ["readFile"],
      pathEndsWith: "b.json",
      pathIncludes: "/a/",
      pathRegex: "^/a/",
    },
  ]);
  assert.equal(baseline.isEnabled(), true);
  assert.equal(
    thrownFault(() => baseline.maybeThrow({ operation: "readFile", path: "/a/b.json" })).id,
    "rule-baseline",
  );

  const invalidRules: readonly (readonly [string, unknown, RegExp])[] = [
    ["id 缺失", { code: "E" }, /at index 0: id must be a non-empty string/],
    ["id 只有空白", { id: "   ", code: "E" }, /at index 0: id must be a non-empty string/],
    ["code 缺失", { id: "a" }, /at index 0: code must be a non-empty string/],
    [
      "operations 为空数组",
      { id: "a", code: "E", operations: [] },
      /at index 0: operations must be a non-empty array/,
    ],
    [
      "operations 不是数组",
      { id: "a", code: "E", operations: "readFile" },
      /operations must be a non-empty array/,
    ],
    [
      "operations 含不支持的值",
      { id: "a", code: "E", operations: ["nope"] },
      /unsupported operation nope/,
    ],
    [
      "maxMatches 为负数",
      { id: "a", code: "E", maxMatches: -1 },
      /maxMatches must be a non-negative integer/,
    ],
    [
      "maxMatches 为小数",
      { id: "a", code: "E", maxMatches: 1.5 },
      /maxMatches must be a non-negative integer/,
    ],
    [
      "pathIncludes 不是字符串",
      { id: "a", code: "E", pathIncludes: 7 },
      /pathIncludes must be a string/,
    ],
    ["pathRegex 不是合法正则", { id: "a", code: "E", pathRegex: "([" }, /pathRegex is invalid/],
    ["message 不是字符串", { id: "a", code: "E", message: 7 }, /message must be a string/],
  ];

  for (const [label, rule, expected] of invalidRules) {
    assert.throws(() => createFsFaultInjector([rule as never]), expected, `应拒绝：${label}`);
  }

  // 报错必须指向真正出问题的那条规则，便于从 E2E 日志定位。
  assert.throws(
    () =>
      createFsFaultInjector([
        { id: "ok", code: "E" },
        { id: "bad", code: "" },
      ]),
    /at index 1: code must be a non-empty string/,
  );
});

test("负例：环境变量解析只做 JSON、数组与对象形状校验，字段校验留给注入器构建", () => {
  // 基准：合法 JSON 数组原样解析。
  assert.deepEqual(parseFsFaultRulesFromEnvValue('[{"id":"a","code":"E"}]'), [
    { id: "a", code: "E" },
  ]);
  assert.deepEqual(parseFsFaultRulesFromEnvValue("[]"), []);

  assert.throws(() => parseFsFaultRulesFromEnvValue("{"), /Invalid QUIN_E2E_FS_FAULTS: /);
  assert.throws(() => parseFsFaultRulesFromEnvValue('{"id":"a"}'), /expected a JSON array/);
  assert.throws(() => parseFsFaultRulesFromEnvValue("null"), /expected a JSON array/);
  assert.throws(
    () => parseFsFaultRulesFromEnvValue("[null]"),
    /at index 0: rule must be an object/,
  );
  assert.throws(
    () => parseFsFaultRulesFromEnvValue('[["a"]]'),
    /at index 0: rule must be an object/,
  );

  // 形状合法但字段缺失的规则能过解析，必须要在建注入器时才失败。
  const parsed = parseFsFaultRulesFromEnvValue("[{}]");
  assert.deepEqual(parsed, [{}]);
  assert.throws(() => createFsFaultInjector(parsed), /at index 0: id must be a non-empty string/);
});

test("主路径：未处于 test 环境且未显式放行时，残留的故障配置被忽略", () => {
  const rules = '[{"id":"rule-env","code":"EIO"}]';

  // 基准：同一份规则文本确实能建出启用的注入器，所以下面的 false 只能来自门禁，而非规则本身不合法。
  assert.equal(createFsFaultInjector(parseFsFaultRulesFromEnvValue(rules)).isEnabled(), true);

  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: rules, QUIN_ENV: "production" }, () => {
    assert.equal(getProcessFsFaultInjector().isEnabled(), false);
    assert.doesNotThrow(() => maybeThrowInjectedFsFault({ operation: "readFile", path: "/any" }));
  });

  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: rules }, () => {
    assert.equal(getProcessFsFaultInjector().isEnabled(), false);
  });

  withFaultEnv(
    {
      [QUIN_E2E_FS_FAULTS_ENV]: rules,
      QUIN_ENV: "production",
      [QUIN_E2E_FS_FAULTS_ALLOW_ENV]: "true",
    },
    () => {
      assert.equal(getProcessFsFaultInjector().isEnabled(), false);
    },
  );
});

test("主路径：test 环境或显式放行时启用，进程级入口同步抛出", () => {
  const rules = '[{"id":"rule-env","code":"EIO"}]';

  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: rules, QUIN_ENV: "test" }, () => {
    assert.equal(getProcessFsFaultInjector().isEnabled(), true);
    const fault = thrownFault(() =>
      maybeThrowInjectedFsFault({ operation: "readFile", path: "/any" }),
    );
    assert.equal(fault.id, "rule-env");
    assert.equal(fault.code, "EIO");
  });

  withFaultEnv(
    {
      [QUIN_E2E_FS_FAULTS_ENV]: rules,
      QUIN_ENV: "production",
      [QUIN_E2E_FS_FAULTS_ALLOW_ENV]: "1",
    },
    () => {
      assert.equal(getProcessFsFaultInjector().isEnabled(), true);
    },
  );

  // 空白串等同未配置；空数组解析成功但没有任何规则。
  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: "   ", QUIN_ENV: "test" }, () => {
    assert.equal(getProcessFsFaultInjector().isEnabled(), false);
  });
  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: "[]", QUIN_ENV: "test" }, () => {
    assert.equal(getProcessFsFaultInjector().isEnabled(), false);
  });
});

test("负例：门禁放行但环境变量不是合法 JSON 数组时，取进程注入器即失败", () => {
  withFaultEnv({ [QUIN_E2E_FS_FAULTS_ENV]: "{", QUIN_ENV: "test" }, () => {
    assert.throws(() => getProcessFsFaultInjector(), /Invalid QUIN_E2E_FS_FAULTS: /);
  });
});

test("边界：进程注入器是记忆化单例，测试替身优先，reset 后按当前环境重新解析", () => {
  withFaultEnv(
    { [QUIN_E2E_FS_FAULTS_ENV]: '[{"id":"rule-env","code":"EIO"}]', QUIN_ENV: "test" },
    () => {
      const first = getProcessFsFaultInjector();
      assert.equal(getProcessFsFaultInjector(), first);

      // 首次解析后环境变量改动不再生效，避免同进程内行为漂移。
      process.env[QUIN_E2E_FS_FAULTS_ENV] =
        '[{"id":"rule-env","code":"EIO"},{"id":"rule-env-2","code":"EIO"}]';
      assert.equal(getProcessFsFaultInjector(), first);

      const fake = createFsFaultInjector();
      setFsFaultInjectorForTests(fake);
      assert.equal(getProcessFsFaultInjector(), fake);
      assert.doesNotThrow(() => maybeThrowInjectedFsFault({ operation: "readFile", path: "/any" }));

      setFsFaultInjectorForTests(null);
      assert.equal(getProcessFsFaultInjector(), first);

      process.env[QUIN_E2E_FS_FAULTS_ENV] = "[]";
      assert.equal(getProcessFsFaultInjector(), first);
      resetProcessFsFaultInjectorForTests();
      assert.equal(getProcessFsFaultInjector().isEnabled(), false);
    },
  );
});
