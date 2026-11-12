import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSqliteSessionStore } from "../../adapters/src/storage/session-store/sqlite-session-store.js";
import { createProjectId, createSessionId, createTurnId } from "@quin/contracts";
import type { QuinProtocolMessage } from "@quin/shared";
import {
  V4_METHODS,
  v4UsageSessionDetailResultSchema,
} from "@quin/shared/quin-protocol-v4";
import { QuinProtocolAgentServer } from "../src/quin-protocol/server.js";
import { createFakeApp } from "./helpers/fake-quin-app.js";

const workspace = {
  workspacePath: "/workspace/app",
  workspaceKey: "/workspace/app",
};

async function requestResult(server: QuinProtocolAgentServer, message: QuinProtocolMessage) {
  const response = await server.handleMessage(message);
  if (!response || !("result" in response)) {
    throw new Error(`Expected protocol success response: ${JSON.stringify(response)}`);
  }
  return response.result;
}

describe("v4/usage/sessionDetail", () => {
  it("serves the session detail shape through the usage store", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-detail-rpc-"));
    const store = createSqliteSessionStore({ dbPath: join(tempRoot, "session.sqlite") });
    const sessionID = createSessionId("rpc-detail");
    const turnID = createTurnId("rpc-detail-turn");
    const now = 1_900_000_000_000;
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("rpc-detail"),
        slug: "rpc-detail",
        directory: tempRoot,
        title: "rpc-detail",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "rpc-detail-row",
        logicalRequestId: "rpc-detail-row",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now - 1000,
        firstTokenAt: now - 900,
        completedAt: now - 500,
        inputTokens: 20,
        outputTokens: 10,
        computedTotalTokens: 30,
      });

      const server = new QuinProtocolAgentServer({
        createQuinApp: (options) => createFakeApp(options),
        cwd: workspace.workspacePath,
        sessionStore: store,
        version: "test-version",
      });

      const result = v4UsageSessionDetailResultSchema.parse(
        await requestResult(server, {
          id: 1,
          method: V4_METHODS.usageSessionDetail,
          params: { sessionId: sessionID },
        }),
      );

      expect(result).toMatchObject({
        sessionId: sessionID,
        requests: 1,
        startedAt: now - 1000,
        endedAt: now - 500,
        inputTokens: 20,
        outputTokens: 10,
        models: [
          { modelId: "model-a", requests: 1, inputTokens: 20, outputTokens: 10, totalTokens: 30 },
        ],
        lastTurn: { turnId: turnID, requests: 1, ratedOutputTokens: 10, genMs: 400 },
        // 会话级加权速度与最近一轮同口径：10 / 0.4s = 25。
        ratedOutputTokens: 10,
        genMs: 400,
        tps: 25,
      });
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("returns null for unknown sessions and when the usage store is absent", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-detail-rpc-missing-"));
    const store = createSqliteSessionStore({ dbPath: join(tempRoot, "session.sqlite") });
    try {
      const withStore = new QuinProtocolAgentServer({
        createQuinApp: (options) => createFakeApp(options),
        cwd: workspace.workspacePath,
        sessionStore: store,
        version: "test-version",
      });
      const missing = v4UsageSessionDetailResultSchema.parse(
        await requestResult(withStore, {
          id: 1,
          method: V4_METHODS.usageSessionDetail,
          params: { sessionId: "sess_missing" },
        }),
      );
      expect(missing).toBeNull();

      const withoutStore = new QuinProtocolAgentServer({
        createQuinApp: (options) => createFakeApp(options),
        cwd: workspace.workspacePath,
        version: "test-version",
      });
      const absent = v4UsageSessionDetailResultSchema.parse(
        await requestResult(withoutStore, {
          id: 2,
          method: V4_METHODS.usageSessionDetail,
          params: { sessionId: "sess_missing" },
        }),
      );
      expect(absent).toBeNull();
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });
});
