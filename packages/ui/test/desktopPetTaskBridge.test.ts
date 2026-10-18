import assert from "node:assert/strict";
import test from "node:test";
import { projectPetTasks } from "../src/desktopPet/useDesktopPetTaskBridge.js";

test("按状态排序并截断字段", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "a",
        title: "完成",
        phase: "completedSuccess",
        lastActivityAt: Date.now(),
      },
      { sessionId: "b", title: "运行中", phase: "streaming" },
      {
        sessionId: "c",
        title: "阻塞",
        phase: "running",
        pendingInteractionSummary: { permissionCount: 2, userInputCount: 0 },
      },
    ],
    new Map(),
  );
  assert.deepEqual(
    tasks.map((task) => task.threadId),
    ["c", "b", "a"],
  );
  assert.equal(tasks[0]?.status, "attention");
  assert.equal(tasks[0]?.attentionCount, 2);
});

test("快照中的 permission 投影为交互卡", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "a",
        title: "任务",
        phase: "running",
        pendingInteractionSummary: { permissionCount: 1, userInputCount: 0 },
      },
    ],
    new Map([
      [
        "a",
        {
          pendingInteractions: [
            {
              interactionId: "i1",
              kind: "permission",
              payload: {
                kind: "permission",
                summary: "允许执行命令？",
                freeText: false,
                options: [{ optionId: "allow", label: "允许", kind: "allowOnce" }],
              },
            },
          ],
        },
      ],
    ]),
  );
  assert.equal(tasks[0]?.interaction?.kind, "permission");
});

test("draft 会话不投影为任务，prewarming/running 仍为运行中", () => {
  const tasks = projectPetTasks(
    [
      { sessionId: "draft", title: "草稿", phase: "draft" },
      { sessionId: "pre", title: "预热", phase: "prewarming" },
      { sessionId: "run", title: "运行", phase: "running" },
    ],
    new Map(),
  );
  assert.deepEqual(
    tasks.map((task) => task.threadId),
    ["pre", "run"],
  );
  assert.ok(tasks.every((task) => task.status === "running"));
});

test("completed 只保留最近一条，其余状态全量保留", () => {
  // 输入约定：已按 lastActivity 降序，越靠前越新。
  const now = Date.now();
  const sessions: Array<{
    sessionId: string;
    title: string;
    phase: "completedSuccess" | "running";
    lastActivityAt?: number;
  }> = Array.from({ length: 25 }, (_, index) => ({
    sessionId: `done-${index}`,
    title: `完成 ${index}`,
    phase: "completedSuccess" as const,
    lastActivityAt: now - index * 1000,
  }));
  sessions.push({ sessionId: "running", title: "运行中", phase: "running" });

  const tasks = projectPetTasks(sessions, new Map());
  const completedIds = tasks
    .filter((task) => task.status === "completed")
    .map((task) => task.threadId);
  assert.deepEqual(completedIds, ["done-0"]);
  assert.equal(tasks.some((task) => task.threadId === "running"), true);
  assert.equal(tasks[0]?.status, "running");
});

test("completed 只保留最近 10 分钟内的一条，历史完成不上报", () => {
  const now = Date.now();
  const tasks = projectPetTasks(
    [
      {
        sessionId: "fresh",
        title: "刚刚完成",
        phase: "completedSuccess",
        lastActivityAt: now,
      },
      {
        sessionId: "fresh-2",
        title: "一分钟前完成",
        phase: "completedSuccess",
        lastActivityAt: new Date(now - 60_000).toISOString(),
      },
      {
        sessionId: "stale",
        title: "一天前完成",
        phase: "completedSuccess",
        lastActivityAt: now - 24 * 60 * 60 * 1000,
      },
      {
        sessionId: "invalid",
        title: "时间无效",
        phase: "completedSuccess",
        lastActivityAt: "not-a-date",
      },
      { sessionId: "run", title: "运行中", phase: "running" },
    ],
    new Map(),
  );
  assert.deepEqual(
    tasks.map((task) => task.threadId),
    ["run", "fresh"],
  );
});

test("fullAccessOption 追加为 neutral 选项", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "a",
        title: "任务",
        phase: "running",
        pendingInteractionSummary: { permissionCount: 1, userInputCount: 0 },
      },
    ],
    new Map([
      [
        "a",
        {
          pendingInteractions: [
            {
              interactionId: "i1",
              kind: "permission",
              payload: {
                kind: "permission",
                summary: "允许执行命令？",
                freeText: false,
                options: [{ optionId: "allow", label: "允许", kind: "allowOnce" }],
                fullAccessOption: {
                  optionId: "fullAccess",
                  label: "完全访问",
                  kind: "custom",
                },
              },
            },
          ],
        },
      ],
    ]),
  );
  const interaction = tasks[0]?.interaction;
  assert.equal(interaction?.kind, "permission");
  if (interaction?.kind !== "permission") return;
  assert.deepEqual(interaction.options[interaction.options.length - 1], {
    optionId: "fullAccess",
    label: "完全访问",
    variant: "neutral",
  });
});

test("无标题时回退默认标题；错误态排在运行态之后、完成态之前", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "done",
        title: "完成",
        phase: "completedSuccess",
        lastActivityAt: Date.now(),
      },
      { sessionId: "failed", title: "失败", phase: "error" },
      { sessionId: "unnamed", title: "", phase: "running" },
    ],
    new Map(),
  );
  assert.deepEqual(
    tasks.map((task) => task.threadId),
    ["failed", "unnamed", "done"],
  );
  assert.equal(tasks[1]?.title, "未命名任务");
});

test("threadId 与 title 按共享上限截断，attentionCount 封顶", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "s".repeat(300),
        title: "t".repeat(300),
        phase: "running",
        pendingInteractionSummary: { permissionCount: 600, userInputCount: 600 },
      },
    ],
    new Map(),
  );
  assert.equal(tasks[0]?.threadId.length, 128);
  assert.equal(tasks[0]?.title.length, 200);
  assert.equal(tasks[0]?.attentionCount, 999);
});

test("userInput 交互把问题和选项投影给气泡", () => {
  const tasks = projectPetTasks(
    [
      {
        sessionId: "a",
        title: "任务",
        phase: "running",
        pendingInteractionSummary: { permissionCount: 0, userInputCount: 1 },
      },
    ],
    new Map([
      [
        "a",
        {
          pendingInteractions: [
            {
              interactionId: "i2",
              kind: "userInput",
              payload: {
                kind: "userInput",
                prompt: "选择方案",
                freeText: true,
                questions: [
                  {
                    question: "用哪个？",
                    header: "方案",
                    multiSelect: false,
                    options: [{ value: "a", label: "方案 A" }],
                  },
                ],
              },
            },
          ],
        },
      ],
    ]),
  );
  const interaction = tasks[0]?.interaction;
  assert.equal(interaction?.kind, "userInput");
  if (interaction?.kind !== "userInput") return;
  assert.equal(interaction.questions[0]?.question, "用哪个？");
  assert.equal(interaction.freeText, true);
});
