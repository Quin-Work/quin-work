import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { HookEventName, createWorkspaceHookBundleSnapshot } from "@quin/contracts";
import type { Logger } from "@quin/contracts";
import { createFileWorkspaceHookTrustStore } from "@quin/adapters/storage";
import {
  buildWorkspaceHookBundleSnapshot,
  createLegacyWorkspaceHookDeclarationDigest,
  createWorkspaceHookDeclarationDigest,
  resolveWorkspaceHookRuntimeRoot,
  workspaceHookReviewItemId,
  type WorkspaceHookSourceInput,
} from "@quin/shared/workspace-hook-discovery";
import { createWorkspaceHookRuntimeSecurity } from "../src/app/workspace-hook-trust.js";
import { migrateWorkspaceHookTrustDigests } from "../src/app/workspace-hook-trust-migration.js";

const WORKSPACE = "local:/workspace";
const BUNDLE = "c".repeat(64);
const DIGEST_A = "a".repeat(64);

const logger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
  child: () => logger,
};

// P2 回归：Settings pretrust（无 task）授权写盘后，运行中 session 必须通过
// reloadTrust 把 Trust store 重载进 coordinator 并重发 admission 状态——否则
// 已信任 Hook 继续被拒、banner pendingCount 停留旧值（bug 根因见
// workspace-hook-trust.ts reloadTrust 注释）。
describe("createWorkspaceHookRuntimeSecurity reloadTrust", () => {
  const cleanup: (() => Promise<void>)[] = [];

  afterEach(async () => {
    await Promise.all(cleanup.splice(0).map((fn) => fn()));
  });

  async function tempHome(): Promise<{ homeDir: string; storePath: string }> {
    const homeDir = await mkdtemp(join(tmpdir(), "hook-trust-reload-"));
    cleanup.push(async () => {
      const { rm } = await import("node:fs/promises");
      await rm(homeDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    });
    const { mkdir } = await import("node:fs/promises");
    const securityDir = join(homeDir, ".quin", "security");
    await mkdir(securityDir, { recursive: true });
    const storePath = join(securityDir, "workspace-hook-trust-v1.json");
    await writeFile(storePath, JSON.stringify({ schemaVersion: 1, records: [] }), "utf8");
    return { homeDir, storePath };
  }

  function snapshot() {
    return createWorkspaceHookBundleSnapshot({
      schemaVersion: 1,
      workspaceIdentity: WORKSPACE,
      discoveredAt: "2026-08-06T00:00:00.000Z",
      digestAlgorithm: "sha256",
      bundleDigest: BUNDLE,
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
          event: HookEventName.SessionStart,
          matcherIndex: 0,
          hookIndex: 0,
          sourceFileIndex: 0,
          sourceRelativePath: ".quin/config.json",
          matcher: "startup",
          type: "command",
          command: "echo project",
          resolvedTimeoutMs: 60_000,
          resolvedMaxOutputBytes: 32_768,
          declarationEnabled: true,
          sourceRootEnabled: true,
          runtimeHooksEnabled: true,
          configuredEnabled: true,
          editable: true,
          declarationDigestAlgorithm: "sha256",
          hookDeclarationDigest: DIGEST_A,
        },
      ],
    });
  }

  it("reloads externally granted trust into the live admission and re-emits state", async () => {
    const { homeDir, storePath } = await tempHome();
    // userConfigPath 指向临时 home 下的空配置：readUserConfig 找不到文件时按空配置处理，
    // store 路径 = <homeDir>/.quin/security/workspace-hook-trust-v1.json。
    const userConfigPath = join(homeDir, ".quin", "cli", "config.json");

    const emitted: Array<{ pendingCount: number }> = [];
    const security = createWorkspaceHookRuntimeSecurity({
      emitAdmissionEvent: async (event) => {
        emitted.push({ pendingCount: event.payload.pendingCount });
      },
      homeDir,
      logger,
      runtimeRoot: { enabled: true },
      sessionId: "sess_test",
      snapshot: snapshot(),
      userConfigPath,
      workspaceHookTrustEnabled: true,
      workingDirectory: "/workspace",
    });
    if (!security) throw new Error("security not created");

    await security.admission.activate("startup");
    expect(emitted.at(-1)?.pendingCount).toBe(1);

    // 模拟 Settings pretrust：另一个写入方直接往 store 文件追加一条 trusted 记录。
    const grantTime = new Date().toISOString();
    await writeFile(
      storePath,
      JSON.stringify({
        schemaVersion: 1,
        records: [
          {
            workspaceIdentity: WORKSPACE,
            hookDeclarationDigest: DIGEST_A,
            digestAlgorithm: "sha256",
            decision: "trusted",
            grantedAt: grantTime,
            bundleDigestAtGrant: BUNDLE,
            eventAtGrant: "SessionStart",
            displayCommandAtGrant: "echo project",
            sourcePathAtGrant: ".quin/config.json",
            sourceDiscoveryOrderAtGrant: 0,
            matcherAtGrant: "startup",
            matcherIndexAtGrant: 0,
            hookIndexAtGrant: 0,
          },
        ],
      }),
      "utf8",
    );

    await security.reloadTrust();

    // coordinator 已重载：该声明从 pending 变 trusted，admission 重发 pendingCount=0。
    expect(emitted.at(-1)?.pendingCount).toBe(0);
    expect(
      security.admission.evaluateDispatch({
        reviewItemId: "item-0",
        hookDeclarationDigest: DIGEST_A,
        bundleDigest: BUNDLE,
      }),
    ).toEqual({ allowed: true });

    // store 文件未被 reload 路径改写（只读重载）。
    const after = JSON.parse(await readFile(storePath, "utf8"));
    expect(after.records).toHaveLength(1);
  });

  it("is a safe no-op when the trust feature is disabled", async () => {
    const { homeDir } = await tempHome();
    const security = createWorkspaceHookRuntimeSecurity({
      homeDir,
      logger,
      runtimeRoot: { enabled: true },
      sessionId: "sess_test",
      snapshot: snapshot(),
      userConfigPath: join(homeDir, ".quin", "cli", "config.json"),
      workspaceHookTrustEnabled: false,
      workingDirectory: "/workspace",
    });
    if (!security) throw new Error("security not created");
    await expect(security.reloadTrust()).resolves.toBeUndefined();
  });
});

// D24 起声明摘要纳入入口脚本内容，摘要算法升级使升级前写下的记录全部失配。
// 这里锁住「旧摘要命中即自动迁移」的可用性修复与它的安全边界。
describe("workspace hook trust digest migration (D24 scriptEntry)", () => {
  const WORKSPACE_PATH = "/workspace";
  const SCRIPT_SHA256 = "e".repeat(64);
  const LEGACY_GRANTED_AT = "2026-11-01T00:00:00.000Z";
  const cleanupFns: (() => Promise<void>)[] = [];

  afterEach(async () => {
    await Promise.all(cleanupFns.splice(0).map((fn) => fn()));
  });

  function sources(command = "node"): WorkspaceHookSourceInput[] {
    return [
      {
        canonicalPath: join(WORKSPACE_PATH, ".quin", "config.json"),
        baseDir: WORKSPACE_PATH,
        discoveryOrder: 0,
        configFileKind: ".quin/config.json",
        explicitProjectConfig: false,
        editable: true,
        hooks: {
          enabled: true,
          events: {
            SessionStart: [
              {
                matcher: "startup",
                hooks: [{ type: "process", command, args: ["hook.mjs"] }],
              },
            ],
          },
        },
      },
    ];
  }

  /** 真实装配的 snapshot：入口脚本可审核（file），因此新旧摘要必然不同。 */
  function snapshot(command = "node") {
    const projectSources = sources(command);
    const built = buildWorkspaceHookBundleSnapshot({
      workspaceIdentity: WORKSPACE,
      workspacePath: WORKSPACE_PATH,
      sources: projectSources,
      runtimeRoot: resolveWorkspaceHookRuntimeRoot(projectSources.map((source) => source.hooks)),
      scriptStates: new Map([
        [
          workspaceHookReviewItemId(0, "SessionStart", 0, 0),
          { kind: "file" as const, sha256: SCRIPT_SHA256 },
        ],
      ]),
      discoveredAt: "2026-11-30T00:00:00.000Z",
    });
    if (!built) throw new Error("snapshot not built");
    return createWorkspaceHookBundleSnapshot(built);
  }

  /** 升级前（v3.18.2）那份记录里的摘要：按旧口径对同一份声明复算。 */
  function legacyDigestOf(snap: ReturnType<typeof snapshot>): string {
    const entry = snap.hooks[0]!;
    return createLegacyWorkspaceHookDeclarationDigest({
      sourceRelativePath: entry.sourceRelativePath,
      sourceDiscoveryOrder: snap.sourceFiles[entry.sourceFileIndex]!.discoveryOrder,
      event: entry.event,
      matcher: entry.matcher,
      matcherIndex: entry.matcherIndex,
      hookIndex: entry.hookIndex,
      hook: { type: "process", command: entry.command, args: [...(entry.args ?? [])] },
      defaultTimeoutMs: entry.resolvedTimeoutMs,
      resolvedMaxOutputBytes: entry.resolvedMaxOutputBytes,
    });
  }

  function trustRecord(hookDeclarationDigest: string) {
    return {
      workspaceIdentity: WORKSPACE,
      hookDeclarationDigest,
      digestAlgorithm: "sha256",
      decision: "trusted",
      grantedAt: LEGACY_GRANTED_AT,
      eventAtGrant: "SessionStart",
      displayCommandAtGrant: "node hook.mjs",
      sourcePathAtGrant: ".quin/config.json",
      sourceDiscoveryOrderAtGrant: 0,
      matcherAtGrant: "startup",
      matcherIndexAtGrant: 0,
      hookIndexAtGrant: 0,
    } as const;
  }

  async function tempStore(records: unknown[]): Promise<{ homeDir: string; storePath: string }> {
    const homeDir = await mkdtemp(join(tmpdir(), "hook-trust-migration-"));
    cleanupFns.push(async () => {
      await rm(homeDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    });
    const directory = join(homeDir, ".quin", "security");
    await mkdir(directory, { recursive: true });
    const storePath = join(directory, "workspace-hook-trust-v1.json");
    await writeFile(storePath, JSON.stringify({ schemaVersion: 1, records }), "utf8");
    return { homeDir, storePath };
  }

  function runtimeSecurity(homeDir: string, snap: ReturnType<typeof snapshot>, emitted: number[]) {
    const projectSources = sources();
    const security = createWorkspaceHookRuntimeSecurity({
      emitAdmissionEvent: async (event) => {
        emitted.push(event.payload.pendingCount);
      },
      homeDir,
      logger,
      runtimeRoot: resolveWorkspaceHookRuntimeRoot(projectSources.map((source) => source.hooks)),
      sessionId: "sess_migration",
      snapshot: snap,
      userConfigPath: join(homeDir, ".quin", "cli", "config.json"),
      workspaceHookTrustEnabled: true,
      workingDirectory: WORKSPACE_PATH,
    });
    if (!security) throw new Error("security not created");
    return security;
  }

  it("旧摘要命中既有记录：自动改写为新摘要并维持已信任", async () => {
    const snap = snapshot();
    const legacyDigest = legacyDigestOf(snap);
    const currentDigest = snap.hooks[0]!.hookDeclarationDigest;
    // 前提：入口脚本进摘要后，同一份声明确实换了摘要（否则这个用例没有意义）。
    expect(legacyDigest).not.toBe(currentDigest);

    const { homeDir, storePath } = await tempStore([trustRecord(legacyDigest)]);
    const emitted: number[] = [];
    const security = runtimeSecurity(homeDir, snap, emitted);

    await security.admission.activate("startup");

    expect(emitted.at(-1)).toBe(0);
    expect(
      security.admission.evaluateDispatch({
        bundleDigest: snap.bundleDigest,
        hookDeclarationDigest: currentDigest,
        reviewItemId: snap.hooks[0]!.reviewItemId,
      }),
    ).toEqual({ allowed: true });

    const stored = JSON.parse(await readFile(storePath, "utf8")) as {
      records: Array<{ hookDeclarationDigest: string; grantedAt: string }>;
    };
    expect(stored.records).toHaveLength(1);
    expect(stored.records[0]!.hookDeclarationDigest).toBe(currentDigest);
    // 授权时间不能被迁移重置：那是「用户当初同意」的时间。
    expect(stored.records[0]!.grantedAt).toBe(LEGACY_GRANTED_AT);
  });

  it("迁移幂等：记录已是新摘要后再次评估不再写盘", async () => {
    const snap = snapshot();
    const { storePath } = await tempStore([trustRecord(legacyDigestOf(snap))]);
    const store = createFileWorkspaceHookTrustStore({ filePath: storePath });
    let writeCalls = 0;
    const countingStore = {
      remapDeclarationDigests: async (
        remapInput: Parameters<typeof store.remapDeclarationDigests>[0],
      ) => {
        writeCalls += 1;
        return store.remapDeclarationDigests(remapInput);
      },
    };

    const first = await migrateWorkspaceHookTrustDigests({
      logger,
      records: (await store.load()).records,
      snapshot: snap,
      store: countingStore,
    });
    expect(first.migratedCount).toBe(1);

    // 第二次用迁移后的记录再规划：旧摘要已不在记录里，应判为零条迁移。
    const second = await migrateWorkspaceHookTrustDigests({
      logger,
      records: first.records,
      snapshot: snap,
      store: countingStore,
    });
    expect(second.migratedCount).toBe(0);
    expect(writeCalls).toBe(1);
  });

  it("新旧摘要都不命中：仍为待授权，且不改写记录", async () => {
    const snap = snapshot();
    // 既有记录属于同一位置但命令已被改过——旧口径也对不上，绝不能自动信任。
    const changedDigest = legacyDigestOf(snapshot("node-changed"));
    expect(changedDigest).not.toBe(legacyDigestOf(snap));

    const { homeDir, storePath } = await tempStore([trustRecord(changedDigest)]);
    const emitted: number[] = [];
    const security = runtimeSecurity(homeDir, snap, emitted);

    await security.admission.activate("startup");

    expect(emitted.at(-1)).toBe(1);
    expect(
      security.admission.evaluateDispatch({
        bundleDigest: snap.bundleDigest,
        hookDeclarationDigest: snap.hooks[0]!.hookDeclarationDigest,
        reviewItemId: snap.hooks[0]!.reviewItemId,
      }),
    ).toMatchObject({ allowed: false });

    const stored = JSON.parse(await readFile(storePath, "utf8")) as {
      records: Array<{ hookDeclarationDigest: string }>;
    };
    expect(stored.records).toHaveLength(1);
    expect(stored.records[0]!.hookDeclarationDigest).toBe(changedDigest);
  });

  it("旧算法口径与升级前一致：无入口脚本时新旧摘要逐字相等", () => {
    const input = {
      sourceRelativePath: ".quin/config.json",
      sourceDiscoveryOrder: 0,
      event: "SessionStart" as const,
      matcher: "startup",
      matcherIndex: 0,
      hookIndex: 0,
      hook: { type: "process" as const, command: "node", args: ["hook.mjs"] },
      defaultTimeoutMs: 60_000,
      resolvedMaxOutputBytes: 32_768,
    };
    expect(createLegacyWorkspaceHookDeclarationDigest(input)).toBe(
      createWorkspaceHookDeclarationDigest(input),
    );
    // 追加 scriptEntry 后必须不同——这正是升级失配的根因，也是迁移必须存在的理由。
    expect(
      createWorkspaceHookDeclarationDigest({
        ...input,
        scriptEntry: { path: "hook.mjs", state: { kind: "file", sha256: SCRIPT_SHA256 } },
      }),
    ).not.toBe(createLegacyWorkspaceHookDeclarationDigest(input));
  });
});
