import assert from "node:assert/strict";
import test from "node:test";

import type { LuanBackgroundTurnAttribution, LuanTaskMeta } from "../src/luan-task-types-core.js";
import {
  CRON_DEFAULT_GROUP_ID,
  OFF_PEAK_DEFAULT_GROUP_ID,
  createInputId,
  createQueryId,
  createSessionTraceId,
  generateTraceId,
  isCronTask,
  isOffPeakTask,
} from "../src/luan-task-types.js";

/**
 * 旧协议兼容面 `luan-task-types.ts` 上真正有运行时行为的契约。
 *
 * 文件里绝大多数名字是纯类型（`LuanError`/`LuanWorkspaceEvent`/快照切片等），
 * 编译后不留值；能被执行的部分只有两类：
 *
 * 1. **id 工厂**（trace/input/query）：返回值会写进日志、agent header 和持久化行，
 *    唯一性是硬要求 —— 复用会让观测链路把两次输入合并成一次。
 * 2. **两个身份判定**（cron / 闲时）：决定侧栏图标与系统分组归属，判定只看
 *    meta 上的标记字段；判错就是把普通任务塞进 cron 分组。
 *
 * 时间戳字段与类型声明不在断言范围内，只钉运行时能观察到的行为。
 */

/** traceId 与 agent 的 UUID trace 对齐，日志/header 直接透传该字符串。 */
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** 基准样本：与持久层落库的普通 task meta 同形。 */
function taskMeta(overrides: Partial<LuanTaskMeta> = {}): LuanTaskMeta {
  return {
    taskId: "task-1",
    traceId: "6a838d0d-9797-4d72-b371-440eb9537b8f",
    title: "把登录改成 OAuth",
    workspacePath: "/workspace/demo",
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_001_000,
    mode: "auto",
    ...overrides,
  };
}

test("运行时导出面只有八个值成员，其余导出都只是类型", async () => {
  const moduleNamespace = (await import("../src/luan-task-types.js")) as unknown as Record<
    string,
    unknown
  >;

  assert.deepEqual(Object.keys(moduleNamespace).sort(), [
    "CRON_DEFAULT_GROUP_ID",
    "OFF_PEAK_DEFAULT_GROUP_ID",
    "createInputId",
    "createQueryId",
    "createSessionTraceId",
    "generateTraceId",
    "isCronTask",
    "isOffPeakTask",
  ]);

  for (const typeOnlyName of [
    "LuanError",
    "LuanTaskMeta",
    "LuanTaskCreateResult",
    "LuanImportSessionsResult",
    "LuanTaskSnapshotBody",
    "LuanWorkspaceEvent",
  ]) {
    assert.equal(
      Object.hasOwn(moduleNamespace, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，运行时不该出现同名值，消费者只能用 import type 引入`,
    );
  }
});

test("四个 id 工厂的基准样本都是 36 位小写 UUID v4", () => {
  const baseline = generateTraceId("task-1");
  assert.match(baseline, UUID_V4, "生成的 traceId 必须对齐 agent 的 UUID trace 格式");
  assert.equal(baseline.length, 36);
  assert.equal(baseline, baseline.toLowerCase(), "id 全小写，大小写混用会让字符串比较分叉");

  const samples = [
    ["generateTraceId", generateTraceId("task-1")],
    ["createSessionTraceId", createSessionTraceId()],
    ["createInputId", createInputId()],
    ["createQueryId", createQueryId()],
  ] as const;
  for (const [name, value] of samples) {
    assert.match(value, UUID_V4, `「${name}」的返回值必须是对齐 agent 的 UUID v4 格式`);
  }
});

test("id 工厂每次调用都产出新值：同一 taskId 不复用，四个工厂混跑两千条无碰撞", () => {
  assert.match(generateTraceId("task-1"), UUID_V4, "基准：同一入参的合法样本先确认能通过");

  const used = new Set<string>();
  for (let index = 0; index < 500; index += 1) {
    used.add(generateTraceId("task-1"));
    used.add(createSessionTraceId());
    used.add(createInputId());
    used.add(createQueryId());
  }
  assert.equal(used.size, 2000, "同一 taskId 反复调用也不能复用 traceId");
  for (const id of used) {
    assert.match(id, UUID_V4);
  }

  assert.notEqual(
    generateTraceId("task-1"),
    generateTraceId("task-1"),
    "同一次调用的两个返回值必须不同",
  );
});

test("generateTraceId 不拿 taskId 派生结果：结果不等于入参，空串入参照样产出新 id", () => {
  assert.match(generateTraceId("task-1"), UUID_V4, "基准：合法 taskId 先确认能通过");

  assert.notEqual(generateTraceId("task-1"), "task-1", "traceId 是新建的 UUID，不是 taskId 回显");
  assert.match(generateTraceId(""), UUID_V4, "空 taskId 在类型上合法，仍要能产出可用 id");
  assert.notEqual(generateTraceId(""), generateTraceId(""), "空入参也不能退化成固定值");
  assert.notEqual(
    generateTraceId("task-1"),
    generateTraceId("task-2"),
    "不同 task 之间不共享 traceId",
  );
});

test("cron 与闲时系统分组 id 是固定字面值，互不相等", () => {
  assert.equal(CRON_DEFAULT_GROUP_ID, "luan-default-group-cron");
  assert.equal(OFF_PEAK_DEFAULT_GROUP_ID, "luan-default-group-off-peak");
  assert.notEqual(CRON_DEFAULT_GROUP_ID, OFF_PEAK_DEFAULT_GROUP_ID);

  assert.equal(CRON_DEFAULT_GROUP_ID.startsWith("luan-default-group-"), true);
  assert.equal(OFF_PEAK_DEFAULT_GROUP_ID.startsWith("luan-default-group-"), true);
});

test("完整 LuanTaskMeta 基准样本：普通任务两个判定都为 false，写进标记后才归位", () => {
  const plainTask = taskMeta();
  assert.equal(isCronTask(plainTask), false);
  assert.equal(isOffPeakTask(plainTask), false);

  assert.equal(isCronTask(taskMeta({ cronAutomationId: "cron-nightly" })), true);
  assert.equal(isOffPeakTask(taskMeta({ offPeakTaskId: "off-peak-a" })), true);
});

test("isCronTask 主路径：持久 meta 的 cronAutomationId 与运行态 automationId 都算定时任务", () => {
  assert.equal(
    isCronTask(taskMeta({ cronAutomationId: "cron-nightly" })),
    true,
    "基准：持久化 meta 上的 cron 身份先确认能通过",
  );

  const runtimeTurn: LuanBackgroundTurnAttribution = { automationId: "auto-1" };
  assert.equal(isCronTask(runtimeTurn), true, "运行态派发对象用的是 automationId 字段名");
  assert.equal(
    isCronTask({ cronAutomationId: "cron-nightly", automationId: "auto-1" }),
    true,
    "两个字段同时存在也成立",
  );
  assert.equal(typeof isCronTask(runtimeTurn), "boolean", "判定结果是严格布尔，不是原始字符串");
});

test("isCronTask 边界与负例：空串、null 都不算定时任务，纯空白串算", () => {
  assert.equal(
    isCronTask(taskMeta({ cronAutomationId: "cron-nightly" })),
    true,
    "基准：同结构的合法输入先确认能通过",
  );

  assert.equal(isCronTask(taskMeta()), false, "没写标记的普通任务不算");
  assert.equal(isCronTask({}), false);
  assert.equal(isCronTask({ cronAutomationId: "", automationId: "" }), false);
  assert.equal(isCronTask({ cronAutomationId: undefined, automationId: undefined }), false);
  assert.equal(
    isCronTask({ cronAutomationId: "", automationId: "auto-1" }),
    true,
    "cron 为空时回落 automationId",
  );
  assert.equal(
    isCronTask({ cronAutomationId: null as unknown as string }),
    false,
    "持久层读回 NULL 不能算定时任务",
  );

  assert.equal(
    isCronTask({ cronAutomationId: "   " }),
    true,
    "判定只做真值判断不做 trim：纯空白串算定时任务（与 workspaceIdentity?.trim() 的仓库约定不一致）",
  );
  assert.equal(isCronTask({ automationId: "   " }), true);
});

test("isOffPeakTask 主路径与边界：只看 offPeakTaskId，空串与 NULL 都不算闲时任务", () => {
  assert.equal(
    isOffPeakTask(taskMeta({ offPeakTaskId: "off-peak-a" })),
    true,
    "基准：持久化 meta 上的闲时身份先确认能通过",
  );

  const offPeakTurn: LuanBackgroundTurnAttribution = {
    offPeakTaskId: "off-peak-a",
    offPeakRunType: "resume",
  };
  assert.equal(isOffPeakTask(offPeakTurn), true, "带 runType 的运行态对象同样成立");
  assert.equal(typeof isOffPeakTask(taskMeta({ offPeakTaskId: "off-peak-a" })), "boolean");

  assert.equal(isOffPeakTask(taskMeta()), false);
  assert.equal(isOffPeakTask({}), false);
  assert.equal(isOffPeakTask({ offPeakTaskId: "" }), false);
  assert.equal(
    isOffPeakTask({ offPeakTaskId: null as unknown as string }),
    false,
    "持久层读回 NULL 不能算闲时任务",
  );
  assert.equal(isOffPeakTask({ offPeakTaskId: "   " }), true, "纯空白串同样是真值");
});

test("两个身份判定互不串台：cron 不看 offPeakTaskId，闲时也不看 cron 标记", () => {
  assert.equal(
    isCronTask(taskMeta({ cronAutomationId: "cron-nightly" })),
    true,
    "基准：两个身份各自的合法样本先确认能通过",
  );
  assert.equal(isOffPeakTask(taskMeta({ offPeakTaskId: "off-peak-a" })), true);

  assert.equal(
    isCronTask({ offPeakTaskId: "off-peak-a" }),
    false,
    "闲时标记不能被当成 cron 身份，否则侧栏会给月亮图标再叠时钟图标",
  );
  assert.equal(isOffPeakTask({ cronAutomationId: "cron-nightly" }), false);
  assert.equal(isOffPeakTask({ automationId: "auto-1" }), false, "运行态 automationId 不算闲时");

  const bothMarked = taskMeta({
    cronAutomationId: "cron-nightly",
    offPeakTaskId: "off-peak-a",
  });
  assert.equal(isCronTask(bothMarked), true);
  assert.equal(isOffPeakTask(bothMarked), true);
});
