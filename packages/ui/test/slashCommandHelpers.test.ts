import { describe, expect, it } from "vitest";
import type { QuinSlashCommand } from "@quin/shared";
import { createStandaloneTranslator } from "../src/i18n/standalone.js";
import {
  buildAppSlashCommandSuggestions,
  buildSkillSuggestions,
  buildSubagentSuggestions,
  buildSlashSuggestions,
  isAppSlashCommandSuggestion,
  localizeSlashCommandDescription,
  replaceActiveSlashToken,
  shouldOfferSideSlashCommand,
} from "../src/slashCommandHelpers.js";

describe("slashCommandHelpers", () => {
  it("buildSlashSuggestions 逐项展示 CLI catalog，不在 UI 维护内建白名单", () => {
    const commands: QuinSlashCommand[] = [
      {
        name: "review",
        description: "run review",
        inputHint: "/review [scope]",
        source: "custom",
      },
      {
        name: "goal",
        description: "set goal",
        source: "builtin",
      },
      {
        name: "compact",
        description: "compact context",
        source: "builtin",
      },
      {
        name: "init",
        description: "create AGENTS.md",
        inputHint: "/init [notes]",
        source: "builtin",
      },
      {
        name: "model",
        description: "switch model",
        source: "builtin",
      },
    ];
    const result = buildSlashSuggestions(commands);
    expect(result).toEqual([
      {
        id: "slash:review",
        trigger: "/",
        value: "review",
        label: "/review [scope]",
        description: "run review",
        keywords: ["review", "run review", "/review [scope]"],
      },
      {
        id: "slash:goal",
        trigger: "/",
        value: "goal",
        label: "/goal",
        description: "set goal",
        keywords: ["goal", "set goal", ""],
      },
      {
        id: "slash:compact",
        trigger: "/",
        value: "compact",
        label: "/compact",
        description: "compact context",
        keywords: ["compact", "compact context", ""],
      },
      {
        id: "slash:init",
        trigger: "/",
        value: "init",
        label: "/init [notes]",
        description: "create AGENTS.md",
        keywords: ["init", "create AGENTS.md", "/init [notes]"],
      },
      {
        id: "slash:model",
        trigger: "/",
        value: "model",
        label: "/model",
        description: "switch model",
        keywords: ["model", "switch model", ""],
      },
    ]);
  });

  it("buildSlashSuggestions 不按旧协议 source 字段过滤 CLI catalog", () => {
    const result = buildSlashSuggestions([
      {
        name: "review",
        description: "legacy custom without source",
      },
      {
        name: "compact",
        description: "Compact context",
      },
    ]);

    expect(result.map((item) => item.value)).toEqual(["review", "compact"]);
  });

  it("buildSlashSuggestions 会规范化已带 / 的 Quin Work Agent 命令名", () => {
    const result = buildSlashSuggestions([
      {
        name: "/compact",
        description: "Compact context",
      },
    ]);

    expect(result).toEqual([
      {
        id: "slash:compact",
        trigger: "/",
        value: "compact",
        label: "/compact",
        description: "Compact context",
        keywords: ["compact", "/compact", "Compact context", ""],
      },
    ]);
  });

  it("buildSlashSuggestions 不为缺失的 CLI catalog 补任何命令", () => {
    expect(buildSlashSuggestions([])).toEqual([]);
  });

  it("buildSubagentSuggestions 只包含 enabled subagents", () => {
    const result = buildSubagentSuggestions([
      {
        id: "a1",
        name: "reviewer",
        description: "review code",
        path: "./agents/reviewer.md",
        scope: "workspace",
        source: "user",
        enabled: true,
      },
      {
        id: "a2",
        name: "disabled",
        description: "hidden",
        path: "./agents/disabled.md",
        scope: "user",
        source: "user",
        enabled: false,
      },
    ]);

    expect(result).toEqual([
      expect.objectContaining({
        id: "subagent:a1",
        trigger: "/",
        value: "reviewer",
      }),
    ]);
  });

  it("buildSubagentSuggestions 复用 mention provider 的同名折叠优先级", () => {
    const result = buildSubagentSuggestions([
      {
        id: "agent-plugin",
        name: "reviewer",
        description: "plugin reviewer",
        path: "/plugins/reviewer/agent.md",
        scope: "user",
        source: "plugin",
        enabled: true,
      },
      {
        id: "agent-workspace",
        name: "reviewer",
        description: "workspace reviewer",
        path: "/repo/.claude/agents/reviewer.md",
        scope: "workspace",
        source: "user",
        enabled: true,
      },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "subagent:agent-workspace",
      value: "reviewer",
      description: "Workspace · workspace reviewer",
      data: {
        path: "/repo/.claude/agents/reviewer.md",
        scope: "workspace",
      },
    });
  });

  it("buildSkillSuggestions 让 / 面板复用 $ 技能展示语义", () => {
    const result = buildSkillSuggestions(
      [
        {
          id: "glm:workspace:code-review",
          name: "code-review",
          description: "review code",
          path: "/repo/.quin/skills/code-review/SKILL.md",
          scope: "workspace",
          pluginName: undefined,
        },
      ],
      "en-US",
    );

    expect(result).toEqual([
      {
        id: "skill:glm:workspace:code-review",
        trigger: "/",
        value: "code-review",
        label: "$code-review",
        description: "Workspace · review code",
        keywords: ["code-review", "review code", "workspace", "skill", "skills"],
        data: {
          path: "/repo/.quin/skills/code-review/SKILL.md",
          scope: "workspace",
        },
      },
    ]);
  });

  it("replaceActiveSlashToken 支持把 /token 替换成 $skill", () => {
    expect(replaceActiveSlashToken("请执行 /cod", "e-review 这里", "$code-review")).toEqual({
      cursorOffset: 17,
      text: "请执行 $code-review  这里",
    });
  });

  it("replaceActiveSlashToken 不把完整 token 后面的正文当 tail 删除", () => {
    expect(replaceActiveSlashToken("请执行 /goal", "修复这个问题", "/goal")).toEqual({
      cursorOffset: 10,
      text: "请执行 /goal 修复这个问题",
    });
  });

  // SSC28：App 层 `/side` 命令由渲染层注入，不写入 CLI catalog。
  it("buildAppSlashCommandSuggestions 生成 App 层命令建议，关键词含中英文别名", () => {
    const noop = () => {};
    const result = buildAppSlashCommandSuggestions([
      {
        value: "side",
        description: "新建并打开一个辅助对话",
        keywords: ["side", "辅助对话", "辅助"],
        run: noop,
      },
    ]);

    expect(result).toEqual([
      {
        id: "app-slash:side",
        trigger: "/",
        value: "side",
        label: "/side",
        description: "新建并打开一个辅助对话",
        keywords: ["side", "新建并打开一个辅助对话", "辅助对话", "辅助"],
      },
    ]);
    expect(isAppSlashCommandSuggestion(result[0]!)).toBe(true);
  });

  it("App 层命令与 CLI 命令的建议 id 前缀互不冲突", () => {
    const cli = buildSlashSuggestions([{ name: "side", description: "cli side" }]);
    expect(isAppSlashCommandSuggestion(cli[0]!)).toBe(false);
  });

  // SSC28：/btw 是 /side 的等价别名，面板中各自独立展示。
  it("buildAppSlashCommandSuggestions 支持 /btw 等价别名独立展示", () => {
    const run = () => {};
    const shared = { description: "新建并打开一个辅助对话", keywords: ["side", "btw"], run };
    const result = buildAppSlashCommandSuggestions([
      { value: "side", ...shared },
      { value: "btw", ...shared },
    ]);

    expect(result.map((item) => ({ id: item.id, label: item.label }))).toEqual([
      { id: "app-slash:side", label: "/side" },
      { id: "app-slash:btw", label: "/btw" },
    ]);
    expect(result.every((item) => isAppSlashCommandSuggestion(item))).toBe(true);
  });

  // Task 19：输入 `/` 后命令面板的内建描述按当前 UI 语言显示。
  describe("buildSlashSuggestions 内建命令描述本地化", () => {
    it("zh-CN 下显示中文描述，关键词同时保留英文原文与中文译文", () => {
      const translate = createStandaloneTranslator("zh-CN");
      const result = buildSlashSuggestions(
        [
          {
            name: "goal",
            description: "Show or set the current session goal.",
            source: "builtin",
          },
          {
            name: "compact",
            description: "Compact the current conversation with optional instructions.",
            source: "builtin",
          },
          {
            name: "init",
            description: "Create or update workspace AGENTS.md instructions.",
            inputHint: "/init [notes]",
            source: "builtin",
          },
          {
            name: "plan",
            description: "Switch to Plan mode and optionally send a task.",
            source: "builtin",
          },
        ],
        { translate },
      );

      expect(result.map((item) => [item.value, item.description])).toEqual([
        ["goal", "查看或设置当前会话目标。"],
        ["compact", "压缩当前对话，可附加说明。"],
        ["init", "创建或更新工作区的 AGENTS.md 指令。"],
        ["plan", "切换到 Plan 模式，并可选择发送任务。"],
      ]);
      // 搜索兼容中英文：命令名、原始英文描述、中文译文都在关键词里。
      expect(result[0]?.keywords).toEqual(
        expect.arrayContaining([
          "goal",
          "Show or set the current session goal.",
          "查看或设置当前会话目标。",
        ]),
      );
      expect(result[2]?.label).toBe("/init [notes]");
      expect(result[2]?.value).toBe("init");
    });

    it("其它 locale（ja-JP）同样显示本地化描述", () => {
      const translate = createStandaloneTranslator("ja-JP");
      const result = buildSlashSuggestions(
        [{ name: "goal", description: "Show or set the current session goal.", source: "builtin" }],
        { translate },
      );

      expect(result[0]?.description).toBe("現在のセッションゴールを表示または設定します。");
    });

    it("未知/插件命令保留原始描述，不被内建文案覆盖", () => {
      const translate = createStandaloneTranslator("zh-CN");
      const result = buildSlashSuggestions(
        [
          { name: "review", description: "run review", source: "custom" },
          { name: "deploy", description: "Deploy to production", source: "builtin" },
        ],
        { translate },
      );

      expect(result.map((item) => item.description)).toEqual(["run review", "Deploy to production"]);
    });

    it("source 为 custom 时即使与内建命令重名也保留自定义描述", () => {
      const translate = createStandaloneTranslator("zh-CN");
      const result = buildSlashSuggestions(
        [{ name: "goal", description: "团队自定义目标命令", source: "custom" }],
        { translate },
      );

      expect(result[0]?.description).toBe("团队自定义目标命令");
    });

    it("无译文（翻译器返回消息 id 本身）时回退原始描述，不暴露键名", () => {
      expect(
        localizeSlashCommandDescription(
          { name: "goal", description: "Show or set the current session goal." },
          (messageId) => messageId,
        ),
      ).toBe("Show or set the current session goal.");
    });

    it("别名命令与规范命令共用同一译文", () => {
      const translate = createStandaloneTranslator("zh-CN");
      const result = buildSlashSuggestions(
        [{ name: "clear", description: "Start a fresh session in the TUI." }],
        { translate },
      );

      expect(result[0]?.description).toBe("在 TUI 中开始新会话。");
    });
  });

  // SSC29：草稿态、辅助对话自身、只读与手机 viewport 不提供 `/side`。
  it("shouldOfferSideSlashCommand 门禁只在主会话可用", () => {
    const base = {
      isDraft: false,
      selectionSideChat: false,
      readOnly: false,
      isMobileViewport: false,
    };
    expect(shouldOfferSideSlashCommand(base)).toBe(true);
    expect(shouldOfferSideSlashCommand({ ...base, isDraft: true })).toBe(false);
    expect(shouldOfferSideSlashCommand({ ...base, selectionSideChat: true })).toBe(false);
    expect(shouldOfferSideSlashCommand({ ...base, readOnly: true })).toBe(false);
    expect(shouldOfferSideSlashCommand({ ...base, isMobileViewport: true })).toBe(false);
  });
});
