import { describe, expect, it } from "vitest";
import { CoreErrorType, createCoreError, type ModelRequestAuth } from "@quin/contracts";
import { OffPeakLifecycle, type OffPeakLifecycleEvent } from "../src/runtime/off-peak/lifecycle.js";
import { OffPeakTicketAuthority } from "../src/runtime/off-peak/model-binding.js";
import { isOffPeakUserTakeover } from "../src/runtime/off-peak/turn.js";
import { createTestRuntimeModel } from "./test-runtime-model.js";

/**
 * 闲时执行链的票据权威与生命周期（不依赖 AgentRuntime 的窄单测）。
 * 覆盖「票据过期如何重试」「用户接管如何打断等待」两条上游行为。
 */

const EXECUTION_ID = "exec-1";
const OFF_PEAK_TASK_ID = "offpeak-1";
const PROVIDER_ID = "account:zai-offpeak-idle-plan";
/** 宿主签发的「票据过期」错误码；与 3106（运行超时）同族。 */
const TICKET_EXPIRED_CODE = "3102";

function ticketExpiredError(providerCode = TICKET_EXPIRED_CODE) {
  return createCoreError(CoreErrorType.ModelError, "off-peak ticket expired", {
    context: { providerId: PROVIDER_ID, providerCode },
    recoverable: false,
  });
}

async function waitFor(predicate: () => boolean, label: string): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error(`timeout: ${label}`);
}

function createHarness() {
  const events: OffPeakLifecycleEvent[] = [];
  // mainRunning 恒为 true：让「等待换票」不被 workChanged 判成完成。
  const work = {
    mainRunning: true,
    backgroundRunning: false,
    pendingNotifications: false,
    pendingInputs: false,
  };
  const lifecycle = new OffPeakLifecycle({
    executionId: EXECUTION_ID,
    offPeakTaskId: OFF_PEAK_TASK_ID,
    ticketId: "ticket-1",
    readWork: () => work,
    emit: (event) => events.push(event),
  });
  const authority = new OffPeakTicketAuthority(lifecycle, {
    ticketId: "ticket-1",
    requestAuth: { apiKey: "sk-initial" },
    providerId: PROVIDER_ID,
    providerErrorCode: TICKET_EXPIRED_CODE,
  });
  return { authority, events, lifecycle };
}

function createCountingModel(script: Array<"ok" | "expired" | "timeout" | "other">) {
  const attempts: string[] = [];
  const model = createTestRuntimeModel({
    providerId: PROVIDER_ID,
    async generateText() {
      const step = script[attempts.length] ?? "ok";
      attempts.push(step);
      if (step === "expired") throw ticketExpiredError();
      if (step === "timeout") throw ticketExpiredError("3106");
      if (step === "other") throw ticketExpiredError("9999");
      return {
        finishReason: "stop",
        text: "ok",
        usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
      };
    },
  });
  return { attempts, model };
}

describe("off-peak 票据权威", () => {
  it("3102 触发换票请求，并在收到新票后重发同一次请求", async () => {
    const harness = createHarness();
    const binding = harness.authority.createBinding();
    const { attempts, model } = createCountingModel(["expired", "ok"]);
    const request = { messages: [], tools: [] } as never;

    const run = binding.wrap(model).generateText(request);
    await waitFor(
      () => harness.events.some((event) => event.type === "ticket_needed"),
      "ticket_needed",
    );
    const needed = harness.events.find((event) => event.type === "ticket_needed");
    expect(needed).toMatchObject({
      executionId: EXECUTION_ID,
      expiredTicketId: "ticket-1",
      offPeakTaskId: OFF_PEAK_TASK_ID,
      renewalId: 1,
      type: "ticket_needed",
    });
    expect(harness.lifecycle.state).toBe("waiting_ticket");
    // 换票之前请求不会重发：重发只能用新票，不能拿过期票赌一次。
    expect(attempts).toEqual(["expired"]);

    expect(
      (needed as { renewalId: number }).renewalId,
    ).toBeGreaterThan(0);
    expect(
      harness.authority.replaceTicket(
        (needed as { renewalId: number }).renewalId,
        "ticket-2",
        { apiKey: "sk-renewed" } satisfies ModelRequestAuth,
      ),
    ).toBe(true);

    await expect(run).resolves.toMatchObject({ text: "ok" });
    expect(attempts).toEqual(["expired", "ok"]);
    expect(harness.lifecycle.state).toBe("running_idle");
    binding.release();
  });

  it("3106（运行超时）同样按票据过期换票", async () => {
    const harness = createHarness();
    const binding = harness.authority.createBinding();
    const { attempts, model } = createCountingModel(["timeout", "ok"]);

    const run = binding.wrap(model).generateText({ messages: [], tools: [] } as never);
    await waitFor(
      () => harness.events.some((event) => event.type === "ticket_needed"),
      "ticket_needed after 3106",
    );
    harness.authority.replaceTicket(1, "ticket-2", { apiKey: "sk-renewed" });
    await expect(run).resolves.toMatchObject({ text: "ok" });
    expect(attempts).toEqual(["timeout", "ok"]);
    binding.release();
  });

  it("非票据类 provider 错误不换票，直接向上抛", async () => {
    const harness = createHarness();
    const binding = harness.authority.createBinding();
    const { attempts, model } = createCountingModel(["other"]);
    await expect(
      binding.wrap(model).generateText({ messages: [], tools: [] } as never),
    ).rejects.toThrowError(/ticket expired/);
    expect(attempts).toEqual(["other"]);
    expect(harness.events.some((event) => event.type === "ticket_needed")).toBe(false);
    binding.release();
  });

  it("换票后鉴权解析用新票材料；等待中的解析在新票安装后恢复", async () => {
    const harness = createHarness();
    const binding = harness.authority.createBinding();
    const source = binding.requestDependencies.requestAuth?.source;
    if (!source) throw new Error("binding must expose an auth source");

    await expect(source.resolve({} as never)).resolves.toEqual({ apiKey: "sk-initial" });

    const renewal = harness.lifecycle.ticketExpired("ticket-1");
    expect(renewal).toBe(1);
    const pending = source.resolve({} as never);
    harness.authority.replaceTicket(renewal!, "ticket-2", { apiKey: "sk-renewed" });
    await expect(pending).resolves.toEqual({ apiKey: "sk-renewed" });
    binding.release();
  });

  it("用户接管让等待中的请求以 off_peak_user_takeover 失败", async () => {
    const harness = createHarness();
    const binding = harness.authority.createBinding();
    const { model } = createCountingModel(["expired", "ok"]);

    const run = binding.wrap(model).generateText({ messages: [], tools: [] } as never);
    await waitFor(
      () => harness.events.some((event) => event.type === "ticket_needed"),
      "ticket_needed",
    );
    harness.lifecycle.takeOver();
    expect(harness.events.some((event) => event.type === "user_takeover")).toBe(true);
    expect(harness.lifecycle.state).toBe("running_user");

    const error = await run.then(
      () => {
        throw new Error("waiting request must reject after takeover");
      },
      (reason: unknown) => reason,
    );
    // 主轮 catch 用这个判定把本轮切回会话常驻选择。
    expect(isOffPeakUserTakeover(error)).toBe(true);
    // 接管后旧票不再续期：之后到达的换票一律不接受。
    expect(harness.authority.replaceTicket(1, "ticket-2", { apiKey: "sk-renewed" })).toBe(false);
    binding.release();
  });

  it("接管后 waitForTicket 不再发放票据", async () => {
    const harness = createHarness();
    harness.lifecycle.takeOver();
    await expect(harness.lifecycle.waitForTicket()).rejects.toMatchObject({
      code: "off_peak_user_takeover",
    });
  });
});
