import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PermissionService, type PermissionToolCapability } from "../src/permission/service.js";
import {
  bashToolEntry,
  isBashInputConcurrencySafe,
  isBashInputReadOnly,
  prepareBashPermissionMatcher,
} from "../src/tool/handlers/bash.js";
import {
  hasBestEffortWritePattern,
  isSearchOrReadBashCommand,
} from "../src/tool/handlers/bash-semantics.js";

describe("bash runtime permission capability", () => {
  it("keeps display classification separate from read-only and concurrency helpers", () => {
    expect(isBashInputReadOnly({ command: "ls" })).toBe(true);
    expect(isBashInputConcurrencySafe({ command: "ls" })).toBe(true);

    expect(isBashInputReadOnly({ command: "ls > out.txt" })).toBe(false);
    expect(isBashInputConcurrencySafe({ command: "ls > out.txt" })).toBe(false);
    expect(isBashInputReadOnly({ command: "find . -exec rm {} \\;" })).toBe(false);
    expect(isBashInputReadOnly({ command: "ls $(touch out.txt)" })).toBe(false);
    expect(isBashInputConcurrencySafe({ command: "ls $(touch out.txt)" })).toBe(false);
    expect(isBashInputReadOnly({ command: "ls `touch out.txt`" })).toBe(false);
  });

  it("uses command safe flags for tree read-only permission", () => {
    expect(isBashInputReadOnly({ command: "tree" })).toBe(true);
    expect(isBashInputReadOnly({ command: "tree -a" })).toBe(true);
    expect(isBashInputReadOnly({ command: "tree -L 2" })).toBe(true);
    expect(isBashInputReadOnly({ command: "tree --charset utf-8 src" })).toBe(true);

    expect(isBashInputReadOnly({ command: "tree -o out.txt" })).toBe(false);
    expect(isBashInputConcurrencySafe({ command: "tree -o out.txt" })).toBe(false);
    expect(isBashInputReadOnly({ command: "tree --bogus" })).toBe(false);
  });

  it("allows a minimal set of simple read-only file and search commands", () => {
    const service = new PermissionService();
    const commands = [
      "pwd",
      "whoami",
      "echo hello",
      "printf '%s\\n' hello",
      "cat README.md",
      "cat < README.md",
      "cat -n README.md",
      "fd --hidden foo src",
      "fdfind -e ts foo src",
      "head -n 20 README.md",
      "tail --lines=50 README.md",
      "wc -l README.md",
      "stat README.md",
      "file README.md",
      "base64 -d fixture.txt",
      "sha256sum package.json",
      "date +%F",
      "hostname -f",
      "man ls",
      "netstat -an",
      "ps -ef",
      "lsof -n -i",
      "pgrep -fl node",
      "pyright --outputjson",
      "ss -tuln",
      "test -f package.json",
      "tput cols",
      "strings fixture.bin",
      "sed -n '1,20p' README.md",
      "jq '.scripts' package.json",
      "xargs grep -n foo",
      "sort README.md",
      "uniq README.md",
      "cut -d: -f1 README.md",
      "tr a-z A-Z README.md",
      "diff -u before.txt after.txt",
      "du -sh .",
      "docker ps --format '{{.Names}}'",
      "docker logs --tail 20 container",
      "gh pr view 123 --json title --repo owner/repo",
      "gh run list --limit 10 --json databaseId",
      "rg -n foo src",
      "rg --files src",
      "rg -g '*.ts' foo src",
      "grep -R -n foo src",
      "grep -R -n foo src 2>&1",
      "grep -R -n foo src 2>/dev/null",
      "grep --include '*.ts' foo src",
      "LC_ALL=C grep -R -n foo src",
      "command grep -R -n foo src",
      "noglob grep -R -n foo src",
    ];

    for (const command of commands) {
      // Windows 上 xargs 不参与只读判定（见 src/tool/handlers/bash-readonly-policy-argv.ts:43），
      // 这里保留 POSIX 语义断言，跳过该条而不是放宽期望。
      if (process.platform === "win32" && command.startsWith("xargs ")) continue;

      expect(isBashInputReadOnly({ command }), command).toBe(true);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(true);

      const decision = service.checkPermission(
        {
          input: { command },
          mode: "build",
          riskLevel: bashToolEntry.metadata.riskLevel,
          toolName: "Bash",
        },
        withRuntimeCapability({ command }),
      );
      expect(decision.decision, command).toBe("allow");
      expect(decision.ruleId, command).toBe("mode.build.readOnly");
    }
  });

  it("keeps risky flags, redirects, and dynamic words out of the read-only Bash allowlist", () => {
    const commands = [
      "cat README.md > out.txt",
      "rg --pre ./filter foo src",
      "rg --pre=./filter foo src",
      "grep foo src > out.txt",
      "cat < /dev/tcp/example.com/80",
      "cat < //server/share",
      "sed -n '1w out.txt' README.md",
      "jq -f filter.jq package.json",
      "jq 'env' package.json",
      "xargs rm -rf",
      "docker ps --context prod",
      "docker logs --host tcp://example.com container",
      "gh pr view 123 --repo https://example.com/repo",
      "date tomorrow",
      "lsof -iTCP@example.com",
      "man ./local.1",
      "pyright --watch",
      "ss dst example.com",
      "test -v PATH",
      "tput clear",
      "rg foo src $(touch out.txt)",
      "FOO=bar grep foo src",
    ];

    for (const command of commands) {
      expect(isBashInputReadOnly({ command }), command).toBe(false);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(false);
    }
  });

  it("allows common read-only inspection Bash commands in plan mode", () => {
    const service = new PermissionService();

    const commands = [
      "rg -n foo src",
      'grep -R -n "already referenced\\|destination physical cluster" src/metaoscpp || true',
      "grep -R -n foo src | head -20",
      "grep -R -n foo src 2>/dev/null",
      "cat < README.md",
      'find src -name "*.ts" -maxdepth 3',
      "find src -type f -name '*.ts'",
      "git status --short",
      "git status --porcelain --branch --untracked-files=all",
      "git diff --name-only --",
      "git diff --exit-code -- src/index.ts",
      "git log --oneline -n 5",
      "git log --oneline -8 -- tests/xxx.ts",
      'grep -rn "minScore" /Users/xxxxx.test.ts; echo "=== check git blame for this test ==="; git log -1 --format="%H %s" -S "uses candidate score only" -- tests/xxx.test.ts',
      "git show --stat HEAD",
      "git ls-files --others --exclude-standard",
      "git rev-parse --show-toplevel",
      "git grep -n foo -- src",
      "git branch --show-current",
      'cd "/workspace/project" && grep -R -n "foo" src',
      'LC_ALL=C cd "/workspace/project" && grep -R -n "foo" src',
    ];

    for (const command of commands) {
      expect(isBashInputReadOnly({ command })).toBe(true);
      expect(isBashInputConcurrencySafe({ command })).toBe(true);

      const readOnlyDecision = service.checkPermission(
        {
          input: { command },
          mode: "plan",
          riskLevel: bashToolEntry.metadata.riskLevel,
          toolName: "Bash",
        },
        withRuntimeCapability({ command }),
      );
      expect(readOnlyDecision.decision).toBe("allow");
      expect(readOnlyDecision.ruleId).toBe("mode.plan.readOnly");
    }

    const writeDecision = service.checkPermission(
      {
        input: { command: "cat README.md > out.txt" },
        mode: "plan",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "cat README.md > out.txt" }),
    );
    expect(writeDecision.decision).toBe("deny");
    expect(writeDecision.ruleId).toBe("mode.plan.nonReadOnly");
  });

  it("allows the grep and fd readonly safe flags", () => {
    const commands = [
      "grep -c foo README.md",
      "grep --count foo README.md",
      "grep --color=never -n foo README.md",
      "grep --colour=never -n foo README.md",
      "grep --silent foo README.md",
      "grep -b foo README.md",
      "grep --byte-offset foo README.md",
      "grep --label stdin foo -",
      "grep -T foo README.md",
      "grep --initial-tab foo README.md",
      "grep -u foo README.md",
      "grep --unix-byte-offsets foo README.md",
      "grep -Z foo README.md",
      "grep --null foo README.md",
      "grep -z foo README.md",
      "grep --null-data foo README.md",
      "grep --group-separator='--' -A 1 foo README.md",
      "grep --no-group-separator -A 1 foo README.md",
      "grep -D read foo README.md",
      "grep --devices=read foo README.md",
      "grep -d skip foo README.md",
      "grep --line-buffered foo README.md",
      "grep -U foo README.md",
      "grep --binary foo README.md",
      "grep --help",
      "grep -V",
      "grep --version",
      "fd --ignore-case foo src",
      "fdfind --ignore-case foo src",
    ];

    for (const command of commands) {
      expect(isBashInputReadOnly({ command }), command).toBe(true);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(true);
    }
  });

  it("allows the direct readonly argv branches", () => {
    const commands = [
      "node -v",
      "node --version",
      "python --version",
      "python3 --version",
      "ip addr",
      "history",
      "history 20",
      "arch",
      "arch --help",
      "ifconfig en0",
      "printf '%d\\n' 42",
      "printf -- '%s\\n' hello",
      "find . -name package.json",
      "find . -newer marker -type f",
      "cal -3",
      "uptime",
      "type grep",
      "unexpand README.md",
      "tsort graph.txt",
      "pr README.md",
    ];

    for (const command of commands) {
      expect(isBashInputReadOnly({ command }), command).toBe(true);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(true);
    }
  });

  it("rejects direct readonly argv negative branches", () => {
    const commands = [
      "node -e 'console.log(1)'",
      "python -c 'print(1)'",
      "history abc",
      "arch -x",
      "printf -v name value",
      "printf '%d\\n' not-a-number",
      "printf '%s\\n' $(touch out.txt)",
      "find . -exec rm {} \\;",
      "find . -files0-from list",
      "ifconfig -a",
    ];

    for (const command of commands) {
      expect(isBashInputReadOnly({ command }), command).toBe(false);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(false);
    }
  });

  it("requires approval for git runtime guard conditions", async () => {
    const service = new PermissionService();
    const testRoot = await mkdtemp(join(tmpdir(), "quin-bash-git-guard-"));
    try {
      const normalRepo = join(testRoot, "normal-repo");
      await writeMinimalGitDir(normalRepo);
      expect(withRuntimeCapability({ command: "git status --short" }, normalRepo)?.readOnly).toBe(
        true,
      );

      const bareLike = join(testRoot, "bare-like");
      await writeGitIndicators(bareLike);
      expect(withRuntimeCapability({ command: "git status --short" }, bareLike).readOnly).toBe(
        false,
      );

      const redirected = join(testRoot, "redirected");
      const redirectedTarget = join(testRoot, "external.git");
      await mkdir(redirected, { recursive: true });
      await writeGitIndicators(redirectedTarget);
      await writeFile(join(redirected, ".git"), `gitdir: ${redirectedTarget}\n`);
      expect(withRuntimeCapability({ command: "git status --short" }, redirected).readOnly).toBe(
        false,
      );

      const decision = service.checkPermission(
        {
          input: { command: "git status --short" },
          mode: "plan",
          riskLevel: bashToolEntry.metadata.riskLevel,
          toolName: "Bash",
        },
        withRuntimeCapability({ command: "git status --short" }, bareLike),
      );
      expect(decision.decision).toBe("deny");
      expect(decision.ruleId).toBe("mode.plan.nonReadOnly");
    } finally {
      await rm(testRoot, { force: true, recursive: true });
    }
  });

  it("keeps mutating Bash commands denied in plan mode", () => {
    const service = new PermissionService();
    const commands = [
      "grep foo src > out.txt",
      "find . -exec rm {} \\;",
      "find . -delete",
      "find . -fprint out.txt",
      "git -c core.pager=cat status",
      "git -C . status --short",
      "git -C/tmp status --short",
      "git --exec-path=/tmp status",
      "git checkout main",
      'cd "/workspace/project" && git status --short',
      "git status && rm out.txt",
      "FOO=bar grep foo src",
    ];

    for (const command of commands) {
      const decision = service.checkPermission(
        {
          input: { command },
          mode: "plan",
          riskLevel: bashToolEntry.metadata.riskLevel,
          toolName: "Bash",
        },
        withRuntimeCapability({ command }),
      );
      expect(decision.decision, command).toBe("deny");
      expect(decision.ruleId, command).toBe("mode.plan.nonReadOnly");
    }
  });

  it("allows read-only Bash commands through the real permission policy", () => {
    const service = new PermissionService();

    const lsDecision = service.checkPermission(
      {
        input: { command: "ls" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "ls" }),
    );
    expect(lsDecision.decision).toBe("allow");
    expect(lsDecision.ruleId).toBe("mode.build.readOnly");

    const redirectDecision = service.checkPermission(
      {
        input: { command: "ls > out.txt" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "ls > out.txt" }),
    );
    expect(redirectDecision.decision).toBe("ask");

    const sedDecision = service.checkPermission(
      {
        input: { command: "sed -i 's/a/b/' file.txt" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "sed -i 's/a/b/' file.txt" }),
    );
    expect(sedDecision.decision).toBe("ask");

    const findExecDecision = service.checkPermission(
      {
        input: { command: "find . -exec rm {} \\;" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "find . -exec rm {} \\;" }),
    );
    expect(findExecDecision.decision).toBe("ask");

    const treeOutputDecision = service.checkPermission(
      {
        input: { command: "tree -o out.txt" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "tree -o out.txt" }),
    );
    expect(treeOutputDecision.decision).toBe("ask");

    const treeSafeFlagDecision = service.checkPermission(
      {
        input: { command: "tree -L 2" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "tree -L 2" }),
    );
    expect(treeSafeFlagDecision.decision).toBe("allow");
    expect(treeSafeFlagDecision.ruleId).toBe("mode.build.readOnly");

    const multilineDecision = service.checkPermission(
      {
        input: { command: "ls\nrm file.txt" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "ls\nrm file.txt" }),
    );
    expect(multilineDecision.decision).toBe("ask");

    const commandSubstitutionDecision = service.checkPermission(
      {
        input: { command: "ls $(touch out.txt)" },
        mode: "build",
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command: "ls $(touch out.txt)" }),
    );
    expect(commandSubstitutionDecision.decision).toBe("ask");
  });

  it("prepares a conservative matcher when Bash security parsing is unavailable", () => {
    const envMatcher = prepareBashPermissionMatcher({
      command: "FOO=bar git push origin main",
    });
    expect(envMatcher?.("git push")).toBe(true);
    expect(envMatcher?.("git push:*")).toBe(true);
    expect(envMatcher?.("npm *")).toBe(true);

    const compoundMatcher = prepareBashPermissionMatcher({
      command: "ls && git status",
    });
    expect(compoundMatcher?.("ls")).toBe(true);
    expect(compoundMatcher?.("git status")).toBe(true);
    expect(compoundMatcher?.("git:*")).toBe(true);
    expect(compoundMatcher?.("rm *")).toBe(true);

    const commandSubstitutionMatcher = prepareBashPermissionMatcher({
      command: "ls $(touch out.txt)",
    });
    expect(commandSubstitutionMatcher?.("ls")).toBe(true);
    expect(commandSubstitutionMatcher?.("rm *")).toBe(true);

    const emptyMatcher = prepareBashPermissionMatcher({ command: "" });
    expect(emptyMatcher?.("anything")).toBe(false);
  });
});

function withRuntimeCapability(input: unknown, cwd = process.cwd()): PermissionToolCapability {
  const runtimeCapability = bashToolEntry.resolvePermissionCapability?.(input, {
    workingDirectory: cwd,
    workspaceRoot: cwd,
  } as never);
  return {
    ...bashToolEntry.metadata,
    ...runtimeCapability,
    permission: bashToolEntry.permission,
    ...(runtimeCapability?.permission
      ? { permission: { ...bashToolEntry.permission, ...runtimeCapability.permission } }
      : undefined),
  };
}

async function writeMinimalGitDir(repoPath: string): Promise<void> {
  await mkdir(join(repoPath, ".git", "objects"), { recursive: true });
  await mkdir(join(repoPath, ".git", "refs"), { recursive: true });
  await writeFile(join(repoPath, ".git", "HEAD"), "ref: refs/heads/main\n");
}

async function writeGitIndicators(repoPath: string): Promise<void> {
  await mkdir(join(repoPath, "objects"), { recursive: true });
  await mkdir(join(repoPath, "refs"), { recursive: true });
  await writeFile(join(repoPath, "HEAD"), "ref: refs/heads/main\n");
}

describe("uniq readonly policy", () => {
  const check = (service: PermissionService, command: string, mode: "build" | "plan") =>
    service.checkPermission(
      {
        input: { command },
        mode,
        riskLevel: bashToolEntry.metadata.riskLevel,
        toolName: "Bash",
      },
      withRuntimeCapability({ command }),
    );

  it("allows read-only uniq forms while requiring approval for output-file and risky forms", () => {
    const service = new PermissionService();

    const safeCommands = [
      "uniq",
      "uniq README.md",
      "uniq -c README.md",
      "uniq -ic README.md",
      "uniq -D README.md",
      "uniq -d -u -i -z README.md",
      "uniq -f 1 -s 2 -w 10 README.md",
      "uniq -f1 -s2 -w10 README.md",
      "uniq --skip-fields=1 --skip-chars 2 --check-chars=10 README.md",
      "uniq --all-repeated README.md",
      "uniq --all-repeated=separate README.md",
      "uniq --group README.md",
      "uniq --group=prepend README.md",
      "uniq --help",
      "uniq --version",
      "uniq -",
      "uniq -c -",
      "uniq -- README.md",
      "uniq -- -c",
      "uniq -- -",
      "uniq --",
      "uniq 'a*.txt'",
      String.raw`uniq a\*`,
      "uniq < README.md",
      "sort README.md | uniq -c",
      "sort *.txt | uniq -c",
      "LC_ALL=C uniq -c README.md",
      "command uniq -c README.md",
    ];

    for (const command of safeCommands) {
      expect(isBashInputReadOnly({ command }), command).toBe(true);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(true);
      expect(check(service, command, "build"), command).toMatchObject({
        decision: "allow",
        ruleId: "mode.build.readOnly",
      });
      expect(check(service, command, "plan"), command).toMatchObject({
        decision: "allow",
        ruleId: "mode.plan.readOnly",
      });
    }

    const unsafeCommands = [
      // 第二个位置参数是输出文件，会直接创建或覆盖目标文件。
      "uniq src.txt dst.txt",
      "uniq -c src.txt dst.txt",
      "uniq -ic src.txt dst.txt",
      "uniq -D src.txt dst.txt",
      "uniq -f 1 src.txt dst.txt",
      "uniq -f1 src.txt dst.txt",
      "uniq --skip-fields=1 src.txt dst.txt",
      "uniq --skip-fields 1 src.txt dst.txt",
      "uniq --skip-chars=2 src.txt dst.txt",
      "uniq --check-chars 5 src.txt dst.txt",
      "uniq --all-repeated src.txt dst.txt",
      "uniq --all-repeated=separate src.txt dst.txt",
      "uniq --group src.txt dst.txt",
      "uniq --group=both src.txt dst.txt",
      "uniq - dst.txt",
      "uniq -c - dst.txt",
      "uniq - -",
      "uniq < src.txt - dst.txt",
      "uniq -- src.txt dst.txt",
      "uniq -- - dst.txt",
      "uniq -c -- -c dst.txt",
      'uniq "" dst.txt',
      "uniq .quin/mcp.json ~/.quin/cli/config.json",
      "uniq C:/work/src.txt C:/work/out.txt",
      // BSD/POSIX 在首个位置参数后停止解析选项（创建名为 -c/-- 的输出文件）；GNU 会重排后置选项写 dst.txt。
      "uniq src.txt -c",
      "uniq src.txt -c dst.txt",
      "uniq src.txt --",
      // 历史 +N / -N 与非法或未知选项。
      "uniq +1 src.txt",
      "uniq +1 src.txt dst.txt",
      "uniq -1 src.txt",
      "uniq -1 src.txt dst.txt",
      "uniq -f src.txt dst.txt",
      "uniq -f -1 src.txt",
      "uniq -f",
      "uniq -cf 1 src.txt",
      "uniq -cf 1 src.txt dst.txt",
      "uniq -Dnone src.txt",
      "uniq -D=none src.txt",
      "uniq -:-c src.txt",
      "uniq -X src.txt",
      "uniq --skip-fields=abc src.txt",
      // 未引用通配符展开后可能变成多个位置参数写输出文件。
      "uniq *.txt",
      "uniq -c a?",
      "uniq [ab]",
      "command -p uniq *.txt",
      "LANG=C uniq *.txt",
      // wrapper、环境变量、重定向、路径与命令链。
      "command uniq src.txt dst.txt",
      "LC_ALL=C uniq src.txt dst.txt",
      "/usr/bin/uniq src.txt",
      "uniq src.txt > dst.txt",
      "sort src.txt | uniq - dst.txt",
      "uniq src.txt && uniq src.txt dst.txt",
    ];

    for (const command of unsafeCommands) {
      expect(isBashInputReadOnly({ command }), command).toBe(false);
      expect(isBashInputConcurrencySafe({ command }), command).toBe(false);
      expect(check(service, command, "build").decision, command).toBe("ask");
      expect(check(service, command, "plan"), command).toMatchObject({
        decision: "deny",
        ruleId: "mode.plan.nonReadOnly",
      });
    }

    // 展示分类与已知写语义同步覆盖 uniq 的写输出形态。
    expect(isSearchOrReadBashCommand("uniq -c README.md")).toEqual({
      isList: false,
      isRead: true,
      isSearch: false,
    });
    expect(isSearchOrReadBashCommand("uniq src.txt dst.txt")).toEqual({
      isList: false,
      isRead: false,
      isSearch: false,
    });
    expect(hasBestEffortWritePattern("uniq -c README.md")).toBe(false);
    expect(hasBestEffortWritePattern("uniq src.txt dst.txt")).toBe(true);
    expect(hasBestEffortWritePattern("uniq src.txt -c")).toBe(true);
    expect(hasBestEffortWritePattern("uniq *.txt")).toBe(true);
  });
});
