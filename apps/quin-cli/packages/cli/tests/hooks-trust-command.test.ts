import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import type { WorkspaceHookTrustCliStatus } from "@quin/bootstrap";
import type { RunContext } from "@quin/shared-types";
import { run } from "../src/run.js";

type CapturedWriteStream = NodeJS.WriteStream & { output(): string };

function stream(): CapturedWriteStream {
  let output = "";
  return {
    output: () => output,
    write(chunk: string | Uint8Array): boolean {
      output += typeof chunk === "string" ? chunk : chunk.toString();
      return true;
    },
  } as CapturedWriteStream;
}

function context(argv: string[]): RunContext & {
  stdout: CapturedWriteStream;
  stderr: CapturedWriteStream;
} {
  return {
    argv,
    stdin: { isTTY: false } as NodeJS.ReadStream,
    stdout: stream(),
    stderr: stream(),
  };
}

function status(overrides: Partial<WorkspaceHookTrustCliStatus> = {}): WorkspaceHookTrustCliStatus {
  return {
    workspacePath: "/repo",
    workspaceIdentity: "/repo",
    bundleDigest: "b".repeat(64),
    reasonCode: "workspace_hooks_pending_trust",
    items: [
      {
        reviewItemId: "item-1",
        event: "SessionStart",
        matcher: "startup",
        displayCommand: "./start.sh",
        sourcePath: ".quin/config.json",
        configuredEnabled: true,
        hookDeclarationDigest: "a".repeat(64),
        trustState: "pending_trust",
      },
    ],
    ...overrides,
  };
}

/**
 * 路径期望值必须由 `path.resolve` 现算，不能写死 POSIX 字面量：
 * 实现用的是 `resolve(cwd, ...)`，在 Windows 上 `resolve("/work", "./repo")`
 * 是 `D:\work\repo` 而不是 `/work/repo`。
 */
const WORK_CWD = resolve("/work");
const WORK_REPO = resolve(WORK_CWD, "./repo");

test("hooks trust status emits stable JSON and resolves a local workspace path", async () => {
  const ctx = context(["hooks", "trust", "status", "--workspace", "./repo", "--json"]);
  const code = await run(ctx, {
    cwd: () => WORK_CWD,
    inspectWorkspaceHookTrust: async (target) => {
      assert.equal(target.workspacePath, WORK_REPO);
      assert.equal(target.workspaceIdentity, undefined);
      return status({ workspacePath: WORK_REPO, workspaceIdentity: WORK_REPO });
    },
  });

  assert.equal(code, 0);
  assert.equal(JSON.parse(ctx.stdout.output()).reasonCode, "workspace_hooks_pending_trust");
  assert.equal(ctx.stderr.output(), "");
});

test("hooks trust grant binds all-current to the exact bundle digest", async () => {
  const bundleDigest = "b".repeat(64);
  const ctx = context([
    "hooks",
    "trust",
    "grant",
    "--workspace",
    "/repo",
    "--all-current",
    "--bundle-digest",
    bundleDigest,
  ]);
  const code = await run(ctx, {
    grantWorkspaceHookTrust: async (input) => {
      // `--workspace` 传的是绝对路径 `/repo`，`path.resolve` 会按当前盘符解析（Windows 为
      // `D:\repo`），所以期望值同样要现算，不能写死 `/repo`。
      assert.equal(input.workspacePath, resolve("/repo"));
      assert.equal(input.allCurrent, true);
      assert.equal(input.bundleDigest, bundleDigest);
      return status({ reasonCode: "workspace_hooks_trusted_persistent" });
    },
  });

  assert.equal(code, 0);
  assert.match(ctx.stdout.output(), /workspace_hooks_trusted_persistent/);
});

test("hooks trust status treats remote identity as identity and inspects the current host path", async () => {
  const ctx = context([
    "hooks",
    "trust",
    "status",
    "--workspace",
    "remote:ssh:host:/repo",
    "--json",
  ]);
  const code = await run(ctx, {
    cwd: () => "/mounted/repo",
    inspectWorkspaceHookTrust: async (target) => {
      // identity 分支下 workspacePath 是 `resolve(cwd)` 的结果，同样按平台现算。
      assert.equal(target.workspacePath, resolve("/mounted/repo"));
      assert.equal(target.workspaceIdentity, "remote:ssh:host:/repo");
      return status({
        workspacePath: resolve("/mounted/repo"),
        workspaceIdentity: "remote:ssh:host:/repo",
      });
    },
  });
  assert.equal(code, 0);
});

test("hooks trust failures use structured reasonCode in JSON mode", async () => {
  const ctx = context([
    "hooks",
    "trust",
    "grant",
    "--workspace",
    "/repo",
    "--all-current",
    "--bundle-digest",
    "c".repeat(64),
    "--json",
  ]);
  const code = await run(ctx, {
    grantWorkspaceHookTrust: async () => {
      throw new Error("workspace_hooks_bundle_changed");
    },
  });
  assert.equal(code, 1);
  assert.deepEqual(JSON.parse(ctx.stdout.output()), {
    accepted: false,
    reasonCode: "workspace_hooks_bundle_changed",
  });
  assert.equal(ctx.stderr.output(), "");
});
