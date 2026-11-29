import { describe, expect, it, vi } from "vitest";
import { OffPeakResidentExecutions } from "../src/session/offPeakResidentExecutions.js";

function createExecutions(overrides: Partial<{ accept: boolean }> = {}) {
  const renew = vi.fn(async () => {});
  const takeover = vi.fn(async () => {});
  const release = vi.fn(async () => {});
  const executions = new OffPeakResidentExecutions({ renew, takeover, release });
  const control = vi.fn(async () => ({ accepted: overrides.accept ?? true }));
  const complete = vi.fn(async () => {});
  const registration = {
    offPeakTaskId: "task-1",
    executionId: "exec-1",
    sessionId: "session-1",
    ticketId: "ticket-a",
    control,
    complete,
  };
  return { executions, renew, takeover, release, control, complete, registration };
}

describe("OffPeakResidentExecutions", () => {
  it("同一任务不能重复注册非终态执行", () => {
    const { executions, registration } = createExecutions();
    const first = executions.register(registration);
    first.admitted();

    expect(() => executions.register(registration)).toThrow(
      "off_peak_execution_already_registered",
    );
    first.dispose();
    // 释放后可以重新注册
    const second = executions.register(registration);
    second.admitted();
    expect(executions.has("task-1")).toBe(true);
  });

  it("ticket_needed 只接受更大的 renewalId，并触发一次续票", async () => {
    const { executions, renew, registration } = createExecutions();
    const handle = executions.register(registration);
    handle.admitted();

    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 2,
    });
    expect(renew).toHaveBeenCalledTimes(1);

    // 迟到的更小 renewalId 被忽略
    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 1,
    });
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it("身份不匹配的通知被忽略", async () => {
    const { executions, renew, registration } = createExecutions();
    executions.register(registration).admitted();

    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "other-exec",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 2,
    });
    expect(renew).not.toHaveBeenCalled();
  });

  it("没有 renewalId 时交付的新票会被释放", async () => {
    const { executions, release, registration } = createExecutions();
    executions.register(registration).admitted();

    const result = await executions.deliverTicket("task-1", "ticket-b", {} as never);

    expect(result).toEqual({ sessionId: "session-1" });
    expect(release).toHaveBeenCalledWith("ticket-b");
  });

  it("接受的新票会以 replace_ticket 交给 CLI", async () => {
    const { executions, control, registration } = createExecutions();
    executions.register(registration).admitted();
    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 1,
    });

    const result = await executions.deliverTicket("task-1", "ticket-b", { token: "t" } as never);

    expect(result).toEqual({ sessionId: "session-1" });
    expect(control).toHaveBeenCalledWith(
      expect.objectContaining({ action: "replace_ticket", ticketId: "ticket-b", renewalId: 1 }),
    );
  });

  it("CLI 拒绝新票时回滚票据、释放新票并报错", async () => {
    const { executions, release, renew, registration } = createExecutions({ accept: false });
    executions.register(registration).admitted();
    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 1,
    });

    await expect(
      executions.deliverTicket("task-1", "ticket-b", {} as never),
    ).rejects.toThrow("off_peak_ticket_handoff_rejected");
    expect(release).toHaveBeenCalledWith("ticket-b");
    // 明确拒绝后允许重新申请
    expect(renew).toHaveBeenCalledTimes(2);
  });

  it("completed 与 ticket_released 都到齐才真正收口", async () => {
    const { executions, complete, registration } = createExecutions();
    executions.register(registration).admitted();

    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "completed",
      outcome: { status: "succeeded" } as never,
    });
    expect(complete).toHaveBeenCalledTimes(1);
    // 票还没释放，任务仍在表里
    expect(executions.has("task-1")).toBe(true);

    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_released",
      ticketId: "ticket-a",
    } as never);
    expect(executions.has("task-1")).toBe(false);
  });

  it("cancel 立刻标记为用户接管，阻止在途续票写回", async () => {
    const { executions, renew, control, registration } = createExecutions();
    executions.register(registration).admitted();
    await executions.handle({
      offPeakTaskId: "task-1",
      executionId: "exec-1",
      sessionId: "session-1",
      type: "ticket_needed",
      renewalId: 1,
    });
    renew.mockClear();

    expect(await executions.cancel("task-1")).toBe(true);
    expect(executions.isUserOwned("task-1")).toBe(true);
    expect(control).toHaveBeenCalledWith(expect.objectContaining({ action: "cancel" }));

    // 取消后 retakeGuard 不再放行
    expect(executions.retakeGuard("task-1")()).toBe(false);
  });

  it("未注册的任务 cancel 返回 false", async () => {
    const { executions } = createExecutions();
    expect(await executions.cancel("missing")).toBe(false);
  });
});
