/* @brand-check-exempt: 本文件测试「从 ZCode 导入会话」的适配器：用例名与断言必须提到来源产品名 ZCode/zcode，否则无法说明在测哪个来源。 */
/**
 * 外部来源会话解析器单测。
 *
 * fixture 全部是**脱敏后的结构样本**（内容换成占位文案，字段名与层级照抄本机真实文件），
 * 每个来源的 fixture 都能在该来源的真实日志里找到对应的行形态。
 * `fixtures/externalImport/home/` 按各来源真实的家目录布局摆放，因此把 `homedir()`
 * 指到它上面就能连着 `listSessionFiles()` / `scan()` 一起验证。
 *
 * 适配器一律**动态导入**：`homedir` 是模块级绑定的具名导入，
 * 只有在 `vi.doMock("node:os")` 之后再 import 才能拿到假家目录。
 */
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { zstdCompressSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExternalSessionSourceAdapter } from "../src/main/externalImport/sessionSourceAdapter.js";

const FIXTURES = fileURLToPath(new URL("./fixtures/externalImport", import.meta.url));
const FIXTURE_HOME = join(FIXTURES, "home");

function fixturePath(...segments: string[]): string {
  return join(FIXTURE_HOME, ...segments);
}

const tempDirs: string[] = [];

afterEach(async () => {
  vi.doUnmock("node:os");
  vi.resetModules();
  await new Promise((resolve) => setTimeout(resolve, 50));
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

interface FixtureAdapters {
  codex: ExternalSessionSourceAdapter;
  kimiCode: ExternalSessionSourceAdapter;
  qoder: ExternalSessionSourceAdapter;
  workbuddy: ExternalSessionSourceAdapter;
  minimaxCode: ExternalSessionSourceAdapter;
  pi: ExternalSessionSourceAdapter;
  zcode: ExternalSessionSourceAdapter;
  deepseekHarness: ExternalSessionSourceAdapter;
  resolveAdapter: (sourceId: string) => ExternalSessionSourceAdapter | null;
  readKimiSessionMetaFromState: (state: Record<string, unknown>) => Record<string, unknown>;
  extractDeepseekHarnessConversation: (
    entries: Array<Record<string, unknown>>,
    filePath: string,
    fallbackTimestamp: number,
  ) => { messages: Array<{ content: string }>; workspacePath?: string; title?: string };
}

async function loadFixtureAdapters(): Promise<FixtureAdapters> {
  vi.resetModules();
  vi.doMock("node:os", async () => {
    const actual = await vi.importActual<typeof import("node:os")>("node:os");
    return { ...actual, homedir: () => FIXTURE_HOME };
  });

  return {
    codex: (await import("../src/main/externalImport/codexSessionAdapter.js"))
      .codexSessionAdapter,
    kimiCode: (await import("../src/main/externalImport/kimiCodeSessionAdapter.js"))
      .kimiCodeSessionAdapter,
    qoder: (await import("../src/main/externalImport/qoderSessionAdapter.js"))
      .qoderSessionAdapter,
    workbuddy: (await import("../src/main/externalImport/workbuddySessionAdapter.js"))
      .workbuddySessionAdapter,
    minimaxCode: (await import("../src/main/externalImport/minimaxCodeSessionAdapter.js"))
      .minimaxCodeSessionAdapter,
    pi: (await import("../src/main/externalImport/piSessionAdapter.js")).piSessionAdapter,
    zcode: (await import("../src/main/externalImport/zcodeSessionAdapter.js"))
      .zcodeSessionAdapter,
    deepseekHarness: (await import("../src/main/externalImport/deepseekHarnessSessionAdapter.js"))
      .deepseekHarnessSessionAdapter,
    resolveAdapter: (await import("../src/main/externalImport/sessionSourceRegistry.js"))
      .resolveExternalSessionSourceAdapter,
    readKimiSessionMetaFromState: (await import("../src/main/externalImport/kimiCodeSessionAdapter.js"))
      .readKimiSessionMetaFromState,
    extractDeepseekHarnessConversation: (
      await import("../src/main/externalImport/deepseekHarnessSessionAdapter.js")
    ).extractDeepseekHarnessConversation,
  };
}

async function parseFixture(
  adapter: ExternalSessionSourceAdapter,
  sourcePath: string,
  sessionId: string,
): Promise<{ contents: string[]; roles: string[]; workspacePath: string; title?: string }> {
  const session = await adapter.parse(
    {
      sourceId: adapter.sourceId,
      sessionId,
      sourcePath,
      createdAt: 0,
      updatedAt: 0,
      messageCount: 0,
    },
    "D:\\target-proj",
  );
  return {
    contents: session.messages.map((message) => message.content),
    roles: session.messages.map((message) => message.role),
    workspacePath: session.workspacePath,
    ...(session.title ? { title: session.title } : {}),
  };
}

const VISIBLE_TURNS = [
  "fixture 里的第一句用户输入",
  "fixture 里的第一条助手回复",
  "fixture 里的第二句用户输入",
  "fixture 里的第二条助手回复",
];

describe("外部来源会话解析器", () => {
  it("Codex：只取界面显示的 item_completed，忽略 developer 与 environment_context 注入", async () => {
    const { codex } = await loadFixtureAdapters();
    const result = await parseFixture(
      codex,
      fixturePath(
        ".codex",
        "sessions",
        "2026",
        "01",
        "02",
        "rollout-2026-01-02T03-04-05-00000000-0000-4000-8000-000000000000.jsonl",
      ),
      "00000000-0000-4000-8000-000000000000",
    );

    expect(result.roles).toEqual(["user", "assistant", "user", "assistant"]);
    expect(result.contents).toEqual(VISIBLE_TURNS);
  });

  it("Kimi Code：注入消息与工具结果不进正文，工作目录取自 state.json", async () => {
    const { kimiCode } = await loadFixtureAdapters();
    const result = await parseFixture(
      kimiCode,
      fixturePath(
        ".kimi-code",
        "sessions",
        "wd_demo_0000",
        "session_demo-0000",
        "agents",
        "main",
        "wire.jsonl",
      ),
      "demo-0000",
    );

    expect(result.contents).toEqual(VISIBLE_TURNS);
    // 目标是调用方给定的归属；原始 cwd 只用于扫描阶段的匹配。
    expect(result.workspacePath).toBe("D:\\target-proj");
  });

  it("Kimi Code：state.json 的 v1 `workDir` 与 v2 `cwd` 都要认，否则一半会话扫出无归属", async () => {
    const { readKimiSessionMetaFromState } = await loadFixtureAdapters();

    expect(readKimiSessionMetaFromState({ id: "session_a", workDir: "D:/legacy-proj" })).toEqual({
      sessionId: "session_a",
      workspacePath: "D:/legacy-proj",
    });
    expect(
      readKimiSessionMetaFromState({
        id: "session_b",
        cwd: "D:/current-proj",
        createdAt: 1_767_323_045_000,
        updatedAt: 1_767_323_103_000,
      }),
    ).toEqual({
      sessionId: "session_b",
      workspacePath: "D:/current-proj",
      createdAt: 1_767_323_045_000,
      updatedAt: 1_767_323_103_000,
    });
    // `New Session` 是占位标题，不是用户看到的名字。
    expect(readKimiSessionMetaFromState({ title: "New Session" })).toEqual({});
  });

  it("Qoder：只认 human 来源的 user 条目，thinking 与 tool_result 不进正文", async () => {
    const { qoder } = await loadFixtureAdapters();
    const result = await parseFixture(
      qoder,
      fixturePath(".qoder", "projects", "C--demo-proj", "demo-session.jsonl"),
      "demo-session",
    );

    expect(result.roles).toEqual(["user", "assistant", "user", "assistant"]);
    expect(result.contents).toEqual(VISIBLE_TURNS);
  });

  it("WorkBuddy：剥掉首轮 system-reminder 注入，reasoning 与 snapshot 条目跳过", async () => {
    const { workbuddy } = await loadFixtureAdapters();
    const result = await parseFixture(
      workbuddy,
      fixturePath(".workbuddy", "projects", "c-demo-proj", "demo-session.jsonl"),
      "demo-session",
    );

    expect(result.contents).toEqual(VISIBLE_TURNS);
  });

  it("MiniMax Code：注入首轮被剥掉，且该来源没有工作目录", async () => {
    const { minimaxCode } = await loadFixtureAdapters();
    const result = await parseFixture(
      minimaxCode,
      fixturePath(
        ".minimax",
        "v2",
        "sessions",
        "2026",
        "01",
        "02",
        "03-04-05-000-session_demo",
        "messages.jsonl",
      ),
      "mvs_demo0000000000000000000000000000",
    );

    expect(result.contents).toEqual([
      "fixture 里的第一条助手回复",
      "fixture 里的第一句用户输入",
      "fixture 里的第二条助手回复",
    ]);

    // 扫描阶段必须如实报"无归属"，让 UI 去要目标工作区，而不是猜一个。
    const candidates = await minimaxCode.scan();
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.workspacePath).toBeUndefined();
    expect(candidates[0]?.messageCount).toBe(3);
  });

  it("PI：只取 message 条目，thinking / toolResult / model_change 跳过", async () => {
    const { pi } = await loadFixtureAdapters();
    const result = await parseFixture(
      pi,
      fixturePath(
        ".pi",
        "agent",
        "sessions",
        "--D--demo-proj--",
        "2026-01-02T03-04-05-000Z_00000000-0000-4000-8000-000000000000.jsonl",
      ),
      "00000000-0000-4000-8000-000000000000",
    );

    expect(result.contents).toEqual(VISIBLE_TURNS);
    expect(result.title).toBe("fixture 会话标题");
  });

  it("ZCode：已经是 Quin 结构，直接过滤空消息并保留 meta 归属", async () => {
    const { zcode } = await loadFixtureAdapters();
    const result = await parseFixture(
      zcode,
      fixturePath(".zcode", "v2", "sessions", "fedcba987654", "own-task.json"),
      "own-task",
    );

    // 空白 content 的那条被丢掉，其余顺序保持。
    expect(result.contents).toEqual(VISIBLE_TURNS);
    expect(result.title).toBe("本地自己产生的会话");
  });

  it("ZCode：带 migrationSource 的副本不算 zcode 自己的会话，枚举与扫描都跳过", async () => {
    const { zcode } = await loadFixtureAdapters();

    // fixture 里两条：`demo-task.json` 是 zcode 从 Claude Code 导入的副本
    // （`meta.migrationSource`），`own-task.json` 才是 zcode 自己产生的会话。
    expect(await zcode.listSessionFiles()).toEqual([
      fixturePath(".zcode", "v2", "sessions", "fedcba987654", "own-task.json"),
    ]);
    expect((await zcode.scan()).map((candidate) => candidate.sessionId)).toEqual(["own-task"]);
  });

  it("ZCode：fixture 家目录没有 SQLite 库时，枚举结果与纯 JSON 时代一致", async () => {
    const { zcode } = await loadFixtureAdapters();

    // fixture home 下不存在 `.zcode/cli/db/db.sqlite`，SQLite 分支必须安静退化成空集，
    // 不能抛异常、也不能凭空多出候选——否则「检测到 N 条」会与真实可导入条数脱节。
    expect(await zcode.listSessionFiles()).toEqual([
      fixturePath(".zcode", "v2", "sessions", "fedcba987654", "own-task.json"),
    ]);
  });

  it("DeepSeek Harness：runtime-context 注入与 reasoning 不进正文，同 turn 的 step 合并", async () => {
    const { extractDeepseekHarnessConversation } = await loadFixtureAdapters();
    const { readJsonLines } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );
    const raw = await readJsonLines(fixturePath(".dsh", "sessions", "demo-proj", "demo-session", "session.v4.jsonl"));
    expect(raw.length).toBeGreaterThan(0);

    const conversation = extractDeepseekHarnessConversation(
      raw,
      fixturePath(".dsh", "sessions", "demo-proj", "demo-session", "session.v4.jsonl"),
      1_767_323_045_000,
    );

    expect(conversation.messages.map((message) => message.content)).toEqual(VISIBLE_TURNS);
    expect(conversation.workspacePath).toBe("D:\\demo-proj");
    expect(conversation.title).toBe("fixture 会话标题");
  });
});

describe("会话文件枚举与扫描", () => {
  it("每个来源只列自己的会话文件，条数与可导入数对得上", async () => {
    const adapters = await loadFixtureAdapters();
    const listed: Array<[ExternalSessionSourceAdapter, number]> = [
      [adapters.codex, 1],
      [adapters.kimiCode, 1],
      [adapters.qoder, 1],
      [adapters.workbuddy, 1],
      [adapters.minimaxCode, 1],
      [adapters.pi, 1],
      [adapters.zcode, 1],
    ];

    for (const [adapter, expected] of listed) {
      const files = await adapter.listSessionFiles();
      expect(files, adapter.sourceId).toHaveLength(expected);
      const candidates = await adapter.scan();
      expect(candidates, adapter.sourceId).toHaveLength(expected);
      expect(candidates[0]?.messageCount, adapter.sourceId).toBeGreaterThan(0);
    }

    // Kimi 的子 agent wire 不该被当成独立会话。
    expect(await adapters.kimiCode.listSessionFiles()).toEqual([
      fixturePath(
        ".kimi-code",
        "sessions",
        "wd_demo_0000",
        "session_demo-0000",
        "agents",
        "main",
        "wire.jsonl",
      ),
    ]);
    // Trae 只有每会话一条的记忆摘要，注册表里必须留空。
    expect(adapters.resolveAdapter("trae")).toBeNull();
  });
});

describe("DeepSeek Harness 多帧 zstd 读取", () => {
  it("逐帧解压：Node 自带的 zstdDecompressSync 只解第一帧，直接用它正文会静默消失", async () => {
    const directory = await mkdtemp(join(tmpdir(), "quin-dsh-"));
    tempDirs.push(directory);
    const sourcePath = join(directory, "session.v4.jsonl.zstd");
    const { readJsonLines } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );
    const lines = (
      await readJsonLines(fixturePath(".dsh", "sessions", "demo-proj", "demo-session", "session.v4.jsonl"))
    ).map((record) => JSON.stringify(record));
    // 真实文件就是"会话头一帧 + 之后每次追加一帧"，这里照抄这个写法定量验证。
    const frames = [lines[0], lines.slice(1).join("\n")].map((chunk) =>
      zstdCompressSync(Buffer.from(`${chunk}\n`, "utf8")),
    );
    await writeFile(sourcePath, Buffer.concat(frames));

    const { decompressZstdFrames, parseJsonLinesFromText } = await import(
      "../src/main/externalImport/zstdJsonlReader.js"
    );
    const parsed = parseJsonLinesFromText(decompressZstdFrames(await readFile(sourcePath)));
    expect(parsed).toHaveLength(lines.length);

    const { deepseekHarnessSessionAdapter } = await import(
      "../src/main/externalImport/deepseekHarnessSessionAdapter.js"
    );
    const session = await deepseekHarnessSessionAdapter.parse(
      {
        sourceId: "deepseek-harness",
        sessionId: "00000000-0000-4000-8000-000000000000",
        sourcePath,
        createdAt: 0,
        updatedAt: 0,
        messageCount: 0,
      },
      "D:\\target-proj",
    );
    expect(session.messages.map((message) => message.content)).toContain(
      "fixture 里的第二条助手回复",
    );
  });
});

describe("会话正文清洗", () => {
  it("整段都是注入的用户消息会被剥成空串（调用方据此丢弃）", async () => {
    const { stripInjectedUserContext } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );
    expect(
      stripInjectedUserContext(
        '<system-reminder data-role="user-context">\n<user_info>\nOS Version: win32\n</user_info>\n</system-reminder>',
      ),
    ).toBe("");
    expect(stripInjectedUserContext("真问题\n<system-reminder>注入</system-reminder>")).toBe(
      "真问题",
    );
  });

  it("ZCode 裸文本注入整条丢弃，真实用户输入不受影响", async () => {
    const { dropInjectedUserMessage } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );

    // 整条即注入 → 丢弃
    expect(
      dropInjectedUserMessage(
        "The TodoWrite tool hasn't been used recently. If you're working on tasks that would benefit from the todo list, use it.",
      ),
    ).toBeNull();
    expect(
      dropInjectedUserMessage("Available agent types for the Agent tool:\n- documents:visual-designer"),
    ).toBeNull();
    expect(
      dropInjectedUserMessage("This session is being continued from a previous conversation."),
    ).toBeNull();
    expect(
      dropInjectedUserMessage('<task-notification>\n<task-id>x</task-id>\n</task-notification>'),
    ).toBeNull();
    // 工具回执：整条就是 "Called the <tool> tool …" + 工具输出行，无用户文本 → 整条丢弃
    expect(
      dropInjectedUserMessage(
        "Called the Read tool with the following input:\n1\tline one\n2\tline two",
      ),
    ).toBeNull();
    // fork 通知
    expect(
      dropInjectedUserMessage("This session was forked from a previous session message.\nparentSession=x"),
    ).toBeNull();

    // 真实用户输入 → 原样保留
    expect(dropInjectedUserMessage("继续")).toBe("继续");
    expect(dropInjectedUserMessage("请完全按照附件UI效果来")).toBe("请完全按照附件UI效果来");
    expect(
      dropInjectedUserMessage("Note: D:\\BaiduNetdiskDownload\\demo\\lesson.mp4"),
    ).toBe("Note: D:\\BaiduNetdiskDownload\\demo\\lesson.mp4");

    // 注入块 + 人话混排 → 只剥块，保留人话
    expect(
      dropInjectedUserMessage("真问题\n<system-reminder>注入</system-reminder>"),
    ).toBe("真问题");
  });

  it("连续助手消息用空行分隔，与消息内 text part 拼接口径一致", async () => {
    const { finalizeVisibleMessages } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );
    const messages = finalizeVisibleMessages(
      [
        { role: "assistant", content: "第一段", timestamp: 1_000 },
        { role: "assistant", content: "第二段", timestamp: 1_100 },
      ],
      500,
    );
    expect(messages.map((message) => message.content)).toEqual(["第一段\n\n第二段"]);
  });

  it("连续助手消息合并成一条，缺失的时间戳按单调不减补齐", async () => {
    const { finalizeVisibleMessages } = await import(
      "../src/main/externalImport/sessionImportUtils.js"
    );
    const messages = finalizeVisibleMessages(
      [
        { role: "user", content: "问", timestamp: 1_000 },
        { role: "assistant", content: "第一段" },
        { role: "assistant", content: "第二段", timestamp: 1_500 },
        { role: "user", content: "再问" },
      ],
      500,
    );

    expect(messages.map((message) => message.content)).toEqual(["问", "第一段\n\n第二段", "再问"]);
    // 首条助手没有时间戳 → 继承 user 的时间；末条 user 也没有 → 继续单调推进。
    expect(messages.map((message) => message.timestamp)).toEqual([1_000, 1_500, 1_500]);
  });
});
