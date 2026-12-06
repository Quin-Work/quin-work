import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { inspectWorkspacePluginRoot } from "@quin/adapters/plugins";
import type { ExecutionPort, ExecutionResult, SessionId } from "@quin/contracts";
import { resolveQuinBuiltinPromptCommand } from "../src/builtin-prompt-command.js";
import { resolveQuinCustomCommandPrompt } from "../src/custom-command-prompt.js";
import { listProtocolSlashCommands } from "../src/quin-protocol/slash-commands.js";
import { setWorkspacePluginTrust } from "../src/workspace-plugin-trust/index.js";

describe("protocol slash command surface", () => {
  it("returns app-supported builtins plus agent-discovered custom commands", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-protocol-slash-"));
    const workspace = join(tempRoot, "workspace");
    const home = join(tempRoot, "home");
    const projectCommands = join(workspace, ".quin", "commands");
    const userCommands = join(home, ".quin", "commands");

    try {
      await mkdir(projectCommands, { recursive: true });
      await mkdir(userCommands, { recursive: true });
      await writeCommand(projectCommands, "review", "Project review", "Project body.");
      await writeCommand(userCommands, "review", "User review", "User body.");
      await writeCommand(userCommands, "ship", "Ship changes", "Ship $ARGUMENTS.", [
        "argument-hint: [target]",
      ]);
      await writeCommand(userCommands, "model", "Reserved custom model", "Should be hidden.");
      await writeCommand(userCommands, "plan", "Reserved custom plan", "Should be hidden.");
      await writeCommand(userCommands, "offline", "Noninteractive disabled", "Hidden.", [
        "disable-noninteractive: true",
      ]);
      // 同名自定义命令不得顶替内置 `/workflow`（保留名）：目录里只剩内置那一行。
      await writeCommand(userCommands, "workflow", "Shadowing workflow", "Should be hidden.");

      const commands = await listProtocolSlashCommands({
        env: { QUIN_ENV: "test" },
        homeDirectory: home,
        skipUserConfig: true,
        workingDirectory: workspace,
      });

      expect(commands.map((command) => ({ name: command.name, source: command.source }))).toEqual([
        { name: "goal", source: "builtin" },
        // `/workflow` 是随 CLI 编译的内置 prompt 命令（builtin-workflow-command.ts）。App `/` 面板
        // 按本目录顺序展示，产品要求工作流紧随目标之后（docs/ui/chat-composer-action-menu.md
        // 「工作流入口」），顺序由 APP_PROTOCOL_VISIBLE_BUILTIN_SLASH_COMMAND_NAMES 决定。
        { name: "workflow", source: "builtin" },
        { name: "compact", source: "builtin" },
        { name: "init", source: "builtin" },
        { name: "plan", source: "builtin" },
        { name: "review", source: "custom" },
        { name: "ship", source: "custom" },
      ]);
      expect(commands.find((command) => command.name === "review")?.description).toBe(
        "User review",
      );
      expect(commands.find((command) => command.name === "ship")?.inputHint).toBe(
        "/ship [target]",
      );
      expect(commands.some((command) => command.name === "model")).toBe(false);
      expect(commands.filter((command) => command.name === "workflow")).toHaveLength(1);
      expect(commands.find((command) => command.name === "workflow")?.inputHint).toBe(
        "/workflow [what the workflow should accomplish]",
      );
      expect(commands.filter((command) => command.name === "plan")).toHaveLength(1);
      expect(commands.find((command) => command.name === "plan")?.description).toBe(
        "Switch to Plan mode and optionally send a task.",
      );
      expect(commands.some((command) => command.name === "offline")).toBe(false);
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("expands prompt custom commands without taking over reserved builtins", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-custom-command-prompt-"));
    const workspace = join(tempRoot, "workspace");
    const home = join(tempRoot, "home");
    const userCommands = join(home, ".quin", "commands");

    try {
      await mkdir(workspace, { recursive: true });
      await mkdir(userCommands, { recursive: true });
      await writeCommand(userCommands, "review", "Review changes", "Review $ARGUMENTS.");
      await writeCommand(userCommands, "init", "Custom init", "Should not expand.");
      await writeCommand(userCommands, "model", "Reserved model", "Should not expand.");

      const options = {
        env: { QUIN_ENV: "test" },
        homeDirectory: home,
        skipUserConfig: true,
        workingDirectory: workspace,
      };
      const prompt = await resolveQuinCustomCommandPrompt("/review src packages", options);

      expect(prompt).toContain("Run custom command /review.");
      expect(prompt).toContain("Command source: user/quin.");
      expect(prompt).toContain("Review src packages.");
      await expect(resolveQuinCustomCommandPrompt("/model glm-5", options)).resolves.toBe(
        undefined,
      );
      await expect(resolveQuinCustomCommandPrompt("/init", options)).resolves.toBe(undefined);
      await expect(resolveQuinCustomCommandPrompt("please /review", options)).resolves.toBe(
        undefined,
      );
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  // DWG-03：灰度关闭时 `/workflow` 不得展开。目录侧已经剃掉了它，但用户仍可手打命令名，
  // 两条路径必须给出同一个结论；同时 `workflow` 是保留名，自定义命令解析对它一律不展开，
  // 用户或插件的同名命令既顶替不了内置语义，也绕不过灰度门。
  it("expands builtin /workflow through the builtin resolver only, gated by the feature flag", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-builtin-workflow-"));
    const workspace = join(tempRoot, "workspace");
    const home = join(tempRoot, "home");
    const userCommands = join(home, ".quin", "commands");
    try {
      await mkdir(workspace, { recursive: true });
      await mkdir(userCommands, { recursive: true });
      await writeCommand(userCommands, "workflow", "Shadowing workflow", "Should not expand.");
      const options = {
        env: { QUIN_ENV: "test" },
        homeDirectory: home,
        skipUserConfig: true,
        workingDirectory: workspace,
      };

      const expanded = resolveQuinBuiltinPromptCommand("/workflow ship it", {
        dynamicWorkflowEnabled: true,
        workingDirectory: workspace,
      });
      expect(expanded).toContain("Required skills: `dynamic-workflows`.");
      expect(expanded).toContain("ship it");
      expect(expanded).not.toContain("Should not expand.");
      // 缺席（TUI / headless）等于开启；显式 false 才挡下。
      expect(
        resolveQuinBuiltinPromptCommand("/workflow ship it", { workingDirectory: workspace }),
      ).toContain("ship it");
      expect(
        resolveQuinBuiltinPromptCommand("/workflow ship it", {
          dynamicWorkflowEnabled: false,
          workingDirectory: workspace,
        }),
      ).toBe(undefined);
      await expect(resolveQuinCustomCommandPrompt("/workflow ship it", options)).resolves.toBe(
        undefined,
      );
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("expands builtin /init into the workspace AGENTS.md prompt", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-builtin-init-"));
    const workspace = join(tempRoot, "workspace");

    try {
      await mkdir(workspace, { recursive: true });
      const prompt = resolveQuinBuiltinPromptCommand("/init include pnpm scripts", {
        workingDirectory: workspace,
      });

      expect(prompt).toContain("built-in /init command");
      expect(prompt).toContain("AGENTS.md");
      expect(prompt).toContain(join(workspace, "AGENTS.md"));
      expect(prompt).toContain(join(workspace, ".quin", "AGENTS.md"));
      expect(prompt).toContain(join(workspace, ".agents", "AGENTS.md"));
      expect(prompt).toContain("they already have an instructions file");
      expect(prompt).not.toContain("Do not create CLAUDE.md or AGNENTS.md");
      expect(prompt).toContain("include pnpm scripts");
      expect(resolveQuinBuiltinPromptCommand("/review", { workingDirectory: workspace })).toBe(
        undefined,
      );
      expect(resolveQuinBuiltinPromptCommand("please /init", { workingDirectory: workspace })).toBe(
        undefined,
      );
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  // 项目目录插件信任（v4.0.0）：插件登记在被当作项目配置读入的文件里（`projectConfigPath`），
  // 未授权前插件发现把它停在待信任态、命令因此不存在。用例按设置页的口径先落一条信任记录：
  // 先 `inspectWorkspacePluginRoot` 取声明摘要，再用同一摘要 `setWorkspacePluginTrust` 写用户域存储。
  it("hands plugin command shell steps to the model with plugin variables resolved", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-plugin-command-shell-"));
    const workspace = join(tempRoot, "workspace");
    const pluginRoot = join(tempRoot, "ralph-loop");
    const commandsRoot = join(pluginRoot, "commands");
    const pluginDataRoot = join(tempRoot, "plugins");
    const home = join(tempRoot, "home");
    const configPath = join(tempRoot, "config.json");
    const sessionId = "sess_shell_expansion" as SessionId;
    // 信任记录按 homedir 定位用户存储：被测链路与写入侧都走默认用户配置路径，把 homedir
    // 指向临时目录后两边才指向同一个文件，也不会碰真实用户目录里的既有授权。
    const previousHome = process.env.HOME;
    const previousUserProfile = process.env.USERPROFILE;
    let capturedRequest: Parameters<ExecutionPort["run"]>[0] | undefined;
    const executionPort: ExecutionPort = {
      async run(request) {
        capturedRequest = request;
        return createExecutionResult("ralph setup output");
      },
    };

    try {
      await mkdir(commandsRoot, { recursive: true });
      await mkdir(join(pluginRoot, ".claude-plugin"), { recursive: true });
      await mkdir(join(workspace, ".quin"), { recursive: true });
      await writeFile(
        join(pluginRoot, ".claude-plugin", "plugin.json"),
        JSON.stringify({ name: "ralph-loop", version: "1.0.0" }),
      );
      await writeCommand(
        commandsRoot,
        "ralph-loop",
        "Start Ralph",
        [
          "Before",
          "```!",
          'echo "${CLAUDE_PLUGIN_ROOT}/scripts/setup-ralph-loop.sh" "$ARGUMENTS"',
          "```",
          "After",
        ].join("\n"),
      );
      await writeFile(
        configPath,
        JSON.stringify({
          plugins: {
            dirs: [pluginRoot],
            enabled: true,
          },
          storage: {
            dir: pluginDataRoot,
          },
        }),
      );
      // 写入侧（`setWorkspacePluginTrust`）只按工作目录做项目配置自动发现，不认识
      // `projectConfigPath`：同一份 `plugins.dirs` 必须再放到项目配置的标准位置，
      // 它才能核对该插件声明并接受信任；被测链路会同时读到两份并去重。
      await writeFile(
        join(workspace, ".quin", "config.json"),
        JSON.stringify({ plugins: { dirs: [pluginRoot] } }),
      );
      process.env.HOME = home;
      process.env.USERPROFILE = home;
      const inspected = await inspectWorkspacePluginRoot({
        rootPath: pluginRoot,
        workspaceRoot: workspace,
      });
      if (inspected === undefined) throw new Error("workspace plugin declaration is missing");
      await expect(
        setWorkspacePluginTrust({
          declarationDigest: inspected.declarationDigest,
          pluginRoot: inspected.pluginRoot,
          trusted: true,
          userConfigPath: join(home, ".quin", "cli", "config.json"),
          workingDirectory: workspace,
        }),
      ).resolves.toEqual({ accepted: true });

      const prompt = await resolveQuinCustomCommandPrompt("/ralph-loop build demo", {
        env: { QUIN_ENV: "test" },
        executionPort,
        projectConfigPath: configPath,
        sessionId,
        skipUserConfig: true,
        workingDirectory: workspace,
      });

      // 自定义命令的 shell 步骤不再由 CLI 执行：改写成交给模型 Bash 工具运行的指令块，
      // 插件变量按插件根解析成文本（Windows 用正斜杠），是否放行仍由权限服务决定。
      expect(prompt).toContain(
        "This shell step comes from the /ralph-loop command file (user/plugin)",
      );
      expect(prompt).toContain(
        `echo "${pluginRoot.replaceAll("\\", "/")}/scripts/setup-ralph-loop.sh" "build demo"`,
      );
      expect(prompt).not.toContain("```!");
      expect(prompt).not.toContain("ralph setup output");
      expect(capturedRequest).toBeUndefined();
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
      // homedir 必须恢复：同文件后续用例按默认用户存储判定授权。
      if (previousHome === undefined) delete process.env.HOME;
      else process.env.HOME = previousHome;
      if (previousUserProfile === undefined) delete process.env.USERPROFILE;
      else process.env.USERPROFILE = previousUserProfile;
    }
  });

  it("marks custom command shell steps with unresolvable variables as not run", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-command-shell-missing-context-"));
    const workspace = join(tempRoot, "workspace");
    const home = join(tempRoot, "home");
    const userCommands = join(home, ".quin", "commands");
    let executionCalled = false;
    const executionPort: ExecutionPort = {
      async run() {
        executionCalled = true;
        return createExecutionResult("should not run");
      },
    };

    try {
      await mkdir(userCommands, { recursive: true });
      await writeCommand(
        userCommands,
        "skill-context",
        "Needs skill context",
        ['```!', 'echo "${CLAUDE_SKILL_DIR}"', "```"].join("\n"),
      );
      await writeCommand(
        userCommands,
        "session-context",
        "Needs session context",
        ['```!', 'echo "${CLAUDE_SESSION_ID}"', "```"].join("\n"),
      );

      const options = {
        env: { QUIN_ENV: "test" },
        executionPort,
        homeDirectory: home,
        skipUserConfig: true,
        workingDirectory: workspace,
      };

      // 解析不再有失败路径：解析不了的变量整块标成「未执行」，绝不把变量原样交给 shell。
      const skillPrompt = await resolveQuinCustomCommandPrompt("/skill-context", options);
      expect(skillPrompt).toContain("was not run");
      expect(skillPrompt).toContain("CLAUDE_SKILL_DIR");
      expect(skillPrompt).not.toContain("```!");
      // 会话变量不属于可在解析期替换的文本变量，因此整块交给模型按原文执行。
      const sessionPrompt = await resolveQuinCustomCommandPrompt("/session-context", options);
      expect(sessionPrompt).toContain(
        "This shell step comes from the /session-context command file",
      );
      expect(sessionPrompt).not.toContain("```!");
      expect(executionCalled).toBe(false);
    } finally {
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });
});

async function writeCommand(
  directory: string,
  name: string,
  description: string,
  body: string,
  extraFrontmatter: string[] = [],
): Promise<void> {
  await writeFile(
    join(directory, `${name}.md`),
    ["---", `description: ${description}`, ...extraFrontmatter, "---", "", body].join("\n"),
  );
}

function createExecutionResult(stdout: string): ExecutionResult {
  const now = new Date();
  return {
    status: "completed",
    exitCode: 0,
    stdout: { text: stdout, bytes: stdout.length, truncated: false },
    stderr: { text: "", bytes: 0, truncated: false },
    durationMs: 1,
    timedOut: false,
    cancelled: false,
    startedAt: now,
    completedAt: now,
  };
}
