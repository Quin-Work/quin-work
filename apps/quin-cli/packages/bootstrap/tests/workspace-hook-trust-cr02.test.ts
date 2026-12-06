// CR-02 回归（docs/specs/workspace-hook-trust.md D23）：
// 远程会话的 workspaceKey 曾被当成路径传给 Trust identity resolver，得到 `host:/remote:…`
// 而与 snapshot 永远不等，远程会话的审核与撤销全部失败。这里覆盖修复后的三条规则：
// - 本会话的远程 key 按执行目录解析，host 命名空间取自 key；
// - 其他会话的远程 key 原样返回（随后被判 mismatch），不得落进本地命名空间；
// - 本地路径按受管 worktree resolver 处理（非 worktree 时即自身）。
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SessionEventType,
  createWorkspaceHookBundleSnapshot,
  type Logger,
  type WorkspaceHookBundleSnapshot,
} from "@quin/contracts";
import {
  InMemoryWorkspaceHookPolicyProvider,
  WorkspaceHookTrustCoordinator,
  createWorkspaceHookRuntimeAdmission,
} from "@quin/core";
import { buildRemoteWorkspaceIdentity } from "@quin/shared";
import {
  WorkspaceHookReviewController,
  type WorkspaceHookReviewLifecycleEvent,
} from "../src/app/workspace-hook-review-controller.js";
import { createTargetTrustIdentityResolver } from "../src/app/workspace-hook-trust.js";

const SSH = { kind: "ssh", host: "example.test", port: 22, username: "coder" } as const;
const SERVER = { kind: "server", serverId: "example-server", url: "https://example.com" } as const;
const EXECUTION_DIR = "/workspace/repo";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createTargetTrustIdentityResolver（CR-02）", () => {
  it("本会话的远程 key 保留 host 命名空间，路径取执行目录，与 snapshot 的 Trust identity 相等", async () => {
    const sessionWorkspaceKey = buildRemoteWorkspaceIdentity(EXECUTION_DIR, SSH);
    const resolveTarget = createTargetTrustIdentityResolver({
      sessionWorkspaceKey,
      workingDirectory: EXECUTION_DIR,
    });
    // 修复前：把整个 workspaceKey 当路径传入，得到 `remote:ssh:…:22:coder:/remote:ssh:…`。
    await expect(resolveTarget(sessionWorkspaceKey)).resolves.toBe(sessionWorkspaceKey);
  });

  it("其他会话的远程 key 原样返回，不进入本地或执行目录命名空间", async () => {
    const sessionWorkspaceKey = buildRemoteWorkspaceIdentity(EXECUTION_DIR, SSH);
    const resolveTarget = createTargetTrustIdentityResolver({
      sessionWorkspaceKey,
      workingDirectory: EXECUTION_DIR,
    });
    const foreign = buildRemoteWorkspaceIdentity("/other/repo", SERVER);
    await expect(resolveTarget(foreign)).resolves.toBe(foreign);
    // 也不得被改写成"本会话 host + 执行目录"的形态（那会让别的会话命中本会话授权）。
    await expect(resolveTarget(foreign)).resolves.not.toBe(sessionWorkspaceKey);
  });

  it("本地路径按 Trust identity resolver 处理；非受管 worktree 时就是自身", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-hook-trust-cr02-"));
    try {
      const resolveTarget = createTargetTrustIdentityResolver({
        sessionWorkspaceKey: root,
        workingDirectory: root,
      });
      await expect(resolveTarget(root)).resolves.toBe(root);
      // 相对路径不是合法 workspaceKey 的形态；resolver 只按传入字符串处理，不做相对路径拼接。
      await expect(resolveTarget(resolve(root))).resolves.toBe(resolve(root));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("WorkspaceHookReviewController（D23：workspaceKey 与 Trust identity 分离）", () => {
  // 受管 worktree 场景：snapshot 的 Trust identity 是源仓库路径，会话对外 workspaceKey 是项目 key。
  const PROJECT_KEY = "/projects/repo";
  const TRUST_IDENTITY = "local:/workspace";

  function snapshot(): WorkspaceHookBundleSnapshot {
    return createWorkspaceHookBundleSnapshot({
      schemaVersion: 1,
      workspaceIdentity: TRUST_IDENTITY,
      discoveredAt: "2026-12-03T00:00:00.000Z",
      sourceFiles: [
        {
          canonicalPath: "/workspace/.quin/config.json",
          baseDir: "/workspace",
          discoveryOrder: 0,
          configFileKind: ".quin/config.json",
          explicitProjectConfig: false,
          editable: true,
          hooksRoot: { enabled: true },
        },
      ],
      hooks: [
        {
          reviewItemId: "item-0",
          event: "SessionStart",
          matcherIndex: 0,
          hookIndex: 0,
          sourceFileIndex: 0,
          sourceRelativePath: ".quin/config.json",
          matcher: "startup",
          type: "command",
          command: "echo project",
          resolvedTimeoutMs: 60_000,
          resolvedMaxOutputBytes: 32_768,
          sourceRootEnabled: true,
          declarationEnabled: true,
          runtimeHooksEnabled: true,
          configuredEnabled: true,
          editable: true,
          declarationDigestAlgorithm: "sha256",
          hookDeclarationDigest: "a".repeat(64),
        },
      ],
      digestAlgorithm: "sha256",
      bundleDigest: "b".repeat(64),
    } as never);
  }

  function fixture() {
    const coordinator = new WorkspaceHookTrustCoordinator({ coordinatorEpoch: "epoch-1" });
    coordinator.replacePersistentTrustRecords([], { status: "missing" });
    const initial = snapshot();
    const admission = createWorkspaceHookRuntimeAdmission({
      coordinator,
      enabled: true,
      ready: Promise.resolve(),
      snapshot: initial,
    });
    const events: WorkspaceHookReviewLifecycleEvent[] = [];
    const logger: Logger = {
      debug: () => undefined,
      info: () => undefined,
      warn: () => undefined,
      error: () => undefined,
      child: () => logger,
    };
    const controller = new WorkspaceHookReviewController({
      admission,
      coordinator,
      host: {
        taskId: "session-1",
        runId: "run-1",
        workspaceLabel: "workspace",
        emit: async (event) => {
          events.push(event);
        },
      },
      logger,
      mutation: { toggle: vi.fn() } as never,
      sessionId: "session-1",
      store: Promise.resolve({ grant: vi.fn(), revoke: vi.fn() } as never),
      workspaceKey: PROJECT_KEY,
      // 生产接线里 target 的 key 先经 resolver 归一到 Trust identity（受管 worktree 的映射
      // 由 adapters 的 identity 测试覆盖）；这里固定映射以隔离控制器的 D23 行为。
      resolveTargetTrustIdentity: async (workspaceKey) =>
        workspaceKey === PROJECT_KEY ? TRUST_IDENTITY : workspaceKey,
    });
    return { admission, controller, events, initial };
  }

  it("按项目 key 发起的 requestReview 能匹配归一后的 Trust identity", async () => {
    const { admission, controller, initial } = fixture();
    await admission.activate("startup");
    const result = await controller.requestReview({
      workspaceIdentity: PROJECT_KEY,
      bundleDigest: initial.bundleDigest,
    });
    expect(result.accepted).toBe(true);
  });

  it("其他 workspace 的 key 仍被判 snapshot mismatch", async () => {
    const { admission, controller, initial } = fixture();
    await admission.activate("startup");
    const result = await controller.requestReview({
      workspaceIdentity: buildRemoteWorkspaceIdentity("/other/repo", SSH),
      bundleDigest: initial.bundleDigest,
    });
    expect(result).toMatchObject({ accepted: false, reasonCode: "workspace_hooks_snapshot_mismatch" });
  });

  it("对外 ReviewRequested 发 workspaceKey 而不是 Trust identity", async () => {
    const { admission, controller, events, initial } = fixture();
    await admission.activate("startup");
    await controller.requestReview({ workspaceIdentity: PROJECT_KEY, bundleDigest: initial.bundleDigest });
    const requested = events.find(
      (event) => event.type === SessionEventType.WorkspaceHookReviewRequested,
    );
    expect(requested?.payload.request.workspaceIdentity).toBe(PROJECT_KEY);
    expect(requested?.payload.request.workspaceIdentity).not.toBe(TRUST_IDENTITY);
  });
});
