import { describe, expect, it } from "vitest";
import {
  expandCustomCommandPrompt,
  handOffCustomCommandShellBlocks,
  splitCustomCommandArguments,
  type CustomCommandContent,
} from "../src/commands/index.js";

describe("custom command expansion", () => {
  it("expands all and positional arguments without shell parsing", () => {
    const command = createCommand("Review $ARGUMENTS then run $1 for $2.");
    const expanded = expandCustomCommandPrompt({
      args: '"auth flow" high',
      command,
    });

    expect(expanded.argumentCount).toBe(2);
    expect(expanded.prompt).toContain('Review "auth flow" high');
    expect(expanded.prompt).toContain("then run auth flow for high");
  });

  it("appends arguments when the template has no placeholders", () => {
    const expanded = expandCustomCommandPrompt({
      args: "src/auth.ts",
      command: createCommand("Review the code."),
    });

    expect(expanded.prompt).toContain("Review the code.");
    expect(expanded.prompt).toContain("User arguments:\nsrc/auth.ts");
  });

  it("hands inline shell blocks off to the model instead of running them at parse time", () => {
    const expanded = expandCustomCommandPrompt({
      args: "",
      command: createCommand("Status: !`git status`"),
    });

    // 解析期不再执行：只改写成 bash 代码块，真正执行交给 Bash 工具（走权限链）。
    expect(expanded.prompt).toContain("```bash\ngit status\n```");
    expect(expanded.prompt).toContain("not from Quin");
    expect(expanded.prompt).toContain("/demo command file (project/quin)");
  });

  it("hands fenced shell blocks off to the model", () => {
    const expanded = expandCustomCommandPrompt({
      args: "",
      command: createCommand("Before\n```!\necho hi\n```\nAfter"),
    });

    expect(expanded.prompt).toContain("```bash\necho hi\n```");
    expect(expanded.prompt).toContain("Before");
    expect(expanded.prompt).toContain("After");
  });

  it("drops empty shell blocks", () => {
    const result = handOffCustomCommandShellBlocks("A !`` B", {
      metadata: { name: "demo", scope: "project", source: "quin" },
    });

    expect(result).toBe("A  B");
  });

  it("expands plugin variables inline but keeps session variables for the shell", () => {
    const result = handOffCustomCommandShellBlocks(
      "!`bash ${CLAUDE_PLUGIN_ROOT}/run.sh $CLAUDE_PROJECT_DIR`",
      {
        metadata: {
          name: "demo",
          scope: "project",
          source: "quin",
          plugin: {
            id: "demo@inline",
            name: "demo",
            rootPath: "C:\\plugins\\demo",
            dataPath: "C:\\plugins\\data",
          },
        },
      },
    );

    // 插件根目录按文本写进命令，Windows 反斜杠转正斜杠；会话变量原样留给 Bash 展开。
    expect(result).toContain("bash C:/plugins/demo/run.sh $CLAUDE_PROJECT_DIR");
  });

  it("refuses to hand off blocks that use variables the shell cannot resolve", () => {
    const result = handOffCustomCommandShellBlocks("!`cat ${CLAUDE_SKILL_DIR}/x`", {
      metadata: { name: "demo", scope: "project", source: "quin" },
    });

    expect(result).toContain("was not run");
    expect(result).toContain("${CLAUDE_SKILL_DIR}");
    expect(result).not.toContain("```bash");
  });

  it("never treats arguments as shell blocks", () => {
    const expanded = expandCustomCommandPrompt({
      args: "!`rm -rf /`",
      command: createCommand("Echo $ARGUMENTS"),
    });

    // 改写早于参数替换，参数文本不会被识别成 shell 块。
    expect(expanded.prompt).toContain("Echo !`rm -rf /`");
    expect(expanded.prompt).not.toContain("```bash");
  });

  it("splits quoted arguments consistently", () => {
    expect(splitCustomCommandArguments("'one two' three\\ four")).toEqual([
      "one two",
      "three four",
    ]);
  });
});

function createCommand(
  content: string,
  metadata?: Partial<CustomCommandContent["metadata"]>,
): CustomCommandContent {
  return {
    bytesRead: content.length,
    content,
    metadata: {
      allowedTools: [],
      description: "Demo command",
      disableNonInteractive: false,
      frontmatterKeys: [],
      name: "demo",
      path: "/tmp/demo.md",
      rootPath: "/tmp",
      scope: "project",
      source: "quin",
      ...metadata,
    },
    sizeBytes: content.length,
    truncated: false,
  };
}
