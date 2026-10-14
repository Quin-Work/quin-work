import assert from "node:assert/strict";
import test from "node:test";
import type {
  SessionEvent,
  VideoGenerationOutcome,
  VideoGenerationPort,
  VideoGenerationTaskSnapshot,
} from "@quin/contracts";
import { InMemoryRuntimeTaskRegistry } from "../src/runtime-task/registry.js";
import { stopVideoGenerationBackgroundTask } from "../src/runtime/methods/background-stop-video-generation.js";
import { generateVideoToolEntry } from "../src/tool/handlers/generate-video.js";
import { projectTask } from "../src/tool/handlers/task-output-projection.js";
import { BackgroundTaskTracker } from "../src/tool/executor/background-tasks.js";

/**
 * 视频生成接在既有 background task 基础设施上（PRD-Quin-Work.md FR-15.6）。
 *
 * 这里断言的是**接线**，不是生成本身：任务登记进 runtime task registry、进度按秒写进条目、
 * 终态把产物写进条目（TaskOutput 读的就是它）、取消落到端口的 cancelTask。
 * 端口那一侧（句柄、进度文案、真的 abort 在飞的请求）在 bootstrap 的
 * test/video-generation-port.test.ts 里断言。
 */

const TASK_ID = "video_bg_1";
const TOOL_CALL = { id: "call-video-1", input: { prompt: "一只猫在跑" }, name: "generate_video" };
const TRACE_CONTEXT = { traceId: "trace-video" };

const COMPLETED_OUTCOME: VideoGenerationOutcome = {
  cost: { amount: 0.5 },
  ok: true,
  videos: [
    {
      artifactId: "artifact-v1",
      byteSize: 4_194_304,
      mimeType: "video/mp4",
      providerId: "video-1",
      seconds: 5,
    },
  ],
};

/**
 * 可控制收场的端口：`getTask` 一直回运行期快照（进度），`waitForTask` 等测试放开。
 * 这就是生产端口暴露给追踪器的那个面。
 */
function controllablePort() {
  let settle!: (snapshot: VideoGenerationTaskSnapshot) => void;
  let progress = "已提交，轮询中（已等待 3 秒）";
  let cancelled = 0;
  const terminal = new Promise<VideoGenerationTaskSnapshot>((resolve) => {
    settle = resolve;
  });
  const running = (): VideoGenerationTaskSnapshot => ({
    progress,
    startedAt: new Date(0),
    status: "running",
    taskId: TASK_ID,
  });
  const port: VideoGenerationPort = {
    async generate() {
      throw new Error("宿主接了后台面，不该走同步路径");
    },
    async startBackground() {
      return { ok: true, taskId: TASK_ID };
    },
    async getTask(taskId) {
      return taskId === TASK_ID ? running() : undefined;
    },
    async waitForTask() {
      return await terminal;
    },
    async cancelTask(taskId) {
      if (taskId !== TASK_ID) return undefined;
      cancelled += 1;
      return {
        ...running(),
        error: "已取消，已停止轮询 provider",
        progress: "已取消",
        status: "cancelled",
      };
    },
  };
  return {
    cancelledCount: () => cancelled,
    port,
    setProgress: (next: string) => {
      progress = next;
    },
    settle,
  };
}

function harness(port: VideoGenerationPort, sessionStore?: unknown) {
  const registry = new InMemoryRuntimeTaskRegistry();
  const events: SessionEvent[] = [];
  const notifications: string[] = [];
  const deps = {
    defaultTimeoutMs: 60_000,
    emitEvent: async (event: SessionEvent) => {
      events.push(event);
    },
    enqueueBackgroundTaskNotification: (notification: { text: string }) => {
      notifications.push(notification.text);
    },
    getMode: () => "default",
    getWorkingDirectory: () => process.cwd(),
    getWorkspaceRoot: () => process.cwd(),
    maxConcurrency: 1,
    permissionBroker: {},
    permissionService: {},
    readFileState: new Map(),
    registry: {},
    runtimeScope: "main",
    runtimeTaskRegistry: registry,
    sessionId: "session-video-bg",
    ...(sessionStore === undefined ? {} : { sessionStore }),
    videoGenerationPort: port,
  };
  return {
    deps: deps as never,
    events,
    notifications,
    registry,
    tracker: new BackgroundTaskTracker(deps as never),
  };
}

async function until(predicate: () => boolean, timeoutMs = 2_000): Promise<void> {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error("条件在超时前没有成立");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

test("工具输出与追踪器对得上：handler 交出的句柄就是被登记的那个后台任务", async () => {
  const controlled = controllablePort();
  const { registry, tracker } = harness(controlled.port);
  // 直接拿 handler 的输出喂追踪器：`status:"backgrounded"` + `backgroundTaskId` 就是两者的契约
  //（isBackgroundTaskLaunch 只认这两个字段）。这一段断了，后台任务就永远不进 registry。
  const output = (await generateVideoToolEntry.handler({ prompt: "一只猫在跑" }, {
    abortSignal: new AbortController().signal,
    toolCallId: "call-video-1",
    videoGenerationPort: controlled.port,
  } as never)) as Record<string, unknown>;

  await tracker.trackBackgroundTask(TOOL_CALL as never, output, TRACE_CONTEXT as never, undefined);

  const task = registry.get(TASK_ID);
  assert.equal(task?.status, "running");
  assert.equal(task?.parentToolCallId, "call-video-1", "工具卡 → 后台详情页的锚不能断");
  assert.equal(await controlled.cancelledCount(), 0);
});

test("登记后台任务：句柄一交出去就进 runtime task registry（TaskOutput 与取消入口都靠它）", async () => {
  const { registry, tracker } = harness(controllablePort().port);

  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  const task = registry.get(TASK_ID);
  assert.equal(task?.type, "local_video_generation");
  assert.equal(task?.isBackgrounded, true);
  assert.equal(task?.status, "running");
  assert.match(task?.progress ?? "", /轮询中/u, "第一拍轮询就把进度写进条目");
  assert.match(task?.description ?? "", /一只猫在跑/u, "题名是 prompt（面板与 TaskOutput 都读它）");
});

test("进度可读：端口每秒的新进度会写回条目（模型 TaskOutput 读到的就是这一行）", async () => {
  const controlled = controllablePort();
  const { registry, tracker } = harness(controlled.port);
  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  controlled.setProgress("已提交，轮询中（已等待 42 秒）");
  await until(() => (registry.get(TASK_ID)?.progress ?? "").includes("42"));

  const projected = await projectTask(registry.get(TASK_ID)!, {
    abortSignal: new AbortController().signal,
  } as never);
  assert.equal(projected.task_type, "local_video_generation");
  assert.match(projected.output, /已等待 42 秒/u);
});

test("完成后结果可从后台任务读出：产物进 resultText，TaskOutput 与完成通知都能拿到", async () => {
  const controlled = controllablePort();
  const { notifications, registry, tracker } = harness(controlled.port);
  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  controlled.settle({
    completedAt: new Date(1_000),
    outcome: COMPLETED_OUTCOME,
    progress: "完成：已生成 1 段视频",
    startedAt: new Date(0),
    status: "completed",
    taskId: TASK_ID,
  });
  await until(() => registry.get(TASK_ID)?.status === "completed");

  const task = registry.get(TASK_ID)!;
  assert.match(
    task.resultText ?? "",
    /artifact-v1/u,
    "产物必须留在条目上（视频没有 outputFile 可读）",
  );
  const projected = await projectTask(task, {
    abortSignal: new AbortController().signal,
  } as never);
  assert.equal(projected.result, task.resultText);
  assert.match(projected.output, /artifact-v1/u);
  assert.ok(
    notifications.some((text) => text.includes(TASK_ID) && text.includes("artifact-v1")),
    "终态要发一条完成通知，里面带着产物",
  );
});

test("失败如实：终态是 failed 且原因留在条目与通知里，不当成成功", async () => {
  const controlled = controllablePort();
  const { notifications, registry, tracker } = harness(controlled.port);
  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  controlled.settle({
    completedAt: new Date(1_000),
    error: "视频任务 job-1 失败。",
    outcome: { message: "视频任务 job-1 失败。", ok: false },
    progress: "失败：视频任务 job-1 失败。",
    startedAt: new Date(0),
    status: "failed",
    taskId: TASK_ID,
  });
  await until(() => registry.get(TASK_ID)?.status === "failed");

  const task = registry.get(TASK_ID)!;
  assert.equal(task.resultText, undefined, "失败没有产物可说");
  assert.match(task.error ?? "", /job-1/u);
  assert.ok(notifications.some((text) => text.includes("job-1")));
});

test("取消走唯一那条停止分派：落到端口的 cancelTask，并记下是谁停的", async () => {
  const controlled = controllablePort();
  const { registry } = harness(controlled.port);
  registry.register({
    isBackgrounded: true,
    startedAt: new Date(0),
    status: "running",
    taskId: TASK_ID,
    type: "local_video_generation",
  });

  const result = await stopVideoGenerationBackgroundTask.call(
    { runtimeTaskRegistry: registry, videoGenerationPort: controlled.port } as never,
    {
      currentStatus: "running",
      existing: undefined,
      registryTask: registry.get(TASK_ID),
      taskId: TASK_ID,
      taskType: "local_video_generation",
    },
    () => {
      throw new Error("端口在场时不该走到能力不支持");
    },
    "model",
  );

  assert.equal(result.ok, true);
  assert.equal(result.ok ? result.status : "", "cancelled");
  assert.equal(result.type, "local_video_generation");
  assert.equal(controlled.cancelledCount(), 1, "取消必须真的传到端口（否则后台还在烧额度）");
  assert.equal(registry.get(TASK_ID)?.stopInitiator, "model");
});

test("端口没有取消能力：如实回能力不支持，不假装停掉了", async () => {
  const registry = new InMemoryRuntimeTaskRegistry();
  const result = await stopVideoGenerationBackgroundTask.call(
    {
      runtimeTaskRegistry: registry,
      videoGenerationPort: { generate: async () => ({ ok: false, message: "x" }) },
    } as never,
    {
      currentStatus: "running",
      existing: undefined,
      registryTask: registry.get(TASK_ID),
      taskId: TASK_ID,
      taskType: "local_video_generation",
    },
    (target) => ({
      ok: false,
      reason: "background_task_cancel_not_supported",
      status: target.currentStatus,
      taskId: target.taskId,
      type: "local_video_generation",
    }),
    "user",
  );

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.reason : "", "background_task_cancel_not_supported");
});

test("终态补账（FR-10.12）：视频完成时把成本与秒数补写进用量行", async () => {
  const settlements: { costAmount?: number; sessionID: string; toolCallID: string; usageCapability?: string; usageQuantity?: number; usageUnit?: string }[] = [];
  const controlled = controllablePort();
  const { registry, tracker } = harness(controlled.port, {
    async settleToolUsageMedia(input: Record<string, unknown>) {
      settlements.push(input as never);
    },
  });
  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  controlled.settle({
    completedAt: new Date(1_000),
    outcome: COMPLETED_OUTCOME,
    progress: "完成：已生成 1 段视频",
    startedAt: new Date(0),
    status: "completed",
    taskId: TASK_ID,
  });
  await until(() => registry.get(TASK_ID)?.status === "completed");
  await until(() => settlements.length > 0);

  assert.deepEqual(settlements, [
    {
      costAmount: 0.5,
      sessionID: "session-video-bg",
      toolCallID: "call-video-1",
      usageCapability: "video",
      usageQuantity: 5,
      usageUnit: "second",
    },
  ]);
});

test("终态补账：失败不补账（没有成本事实，也不写 0）", async () => {
  const settlements: unknown[] = [];
  const controlled = controllablePort();
  const { registry, tracker } = harness(controlled.port, {
    async settleToolUsageMedia(input: unknown) {
      settlements.push(input);
    },
  });
  await tracker.trackBackgroundTask(
    TOOL_CALL as never,
    { backgroundTaskId: TASK_ID, status: "backgrounded" },
    TRACE_CONTEXT as never,
    undefined,
  );

  controlled.settle({
    completedAt: new Date(1_000),
    error: "provider 拒绝了这次请求",
    outcome: { message: "provider 拒绝了这次请求", ok: false },
    progress: "失败",
    startedAt: new Date(0),
    status: "failed",
    taskId: TASK_ID,
  });
  await until(() => registry.get(TASK_ID)?.status === "failed");
  await new Promise((resolve) => setTimeout(resolve, 30));

  assert.deepEqual(settlements, [], "失败没有可补的成本事实");
});
