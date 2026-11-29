import { describe, expect, it, vi } from "vitest";
import {
  ProviderProvisioningEnvironmentCoordinator,
  ProviderProvisioningExecutionError,
} from "../src/main/providerProvisioningEnvironmentCoordinator.js";

describe("Provider Provisioning Environment Coordinator", () => {
  it("coalesces multiple registrations of one Environment into one initial sync", async () => {
    const executeA = vi.fn(async () => undefined);
    const executeB = vi.fn(async () => undefined);
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();

    const first = coordinator.register("ssh:one", "host-a", executeA);
    const second = coordinator.register("ssh:one", "host-b", executeB);
    await first.initialSync;
    await second.initialSync;

    expect(executeA.mock.calls.length + executeB.mock.calls.length).toBe(1);
  });

  it("syncs different Environments independently", async () => {
    const executeA = vi.fn(async () => undefined);
    const executeB = vi.fn(async () => undefined);
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();

    await Promise.all([
      coordinator.register("ssh:one", "host-a", executeA).initialSync,
      coordinator.register("docker:two", "host-b", executeB).initialSync,
    ]);

    expect(executeA).toHaveBeenCalledOnce();
    expect(executeB).toHaveBeenCalledOnce();
  });

  it("runs one trailing refresh with the latest generation", async () => {
    let finishFirst: (() => void) | undefined;
    const execute = vi
      .fn<() => Promise<void>>()
      .mockImplementationOnce(() => new Promise<void>((resolve) => (finishFirst = resolve)))
      .mockResolvedValue(undefined);
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();
    const registration = coordinator.register("ssh:one", "host-a", execute);
    await vi.waitFor(() => expect(execute).toHaveBeenCalledOnce());

    const saveA = coordinator.requestAll("personal-config");
    const saveB = coordinator.requestAll("credential");
    finishFirst?.();
    await Promise.all([registration.initialSync, saveA, saveB]);

    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("keeps one pending intent while offline and drains it when the Environment returns", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();
    const first = coordinator.register(
      "ssh:one",
      "host-a",
      vi.fn(async () => undefined),
    );
    await first.initialSync;
    first.dispose();

    void coordinator.requestAll("personal-config");
    const execute = vi.fn(async () => undefined);
    const second = coordinator.register("ssh:one", "host-b", execute);
    await second.initialSync;

    expect(execute).toHaveBeenCalledOnce();
  });

  it("hands an interrupted generation to another online Host", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();
    let rejectFirst: ((error: Error) => void) | undefined;
    const first = coordinator.register(
      "ssh:one",
      "host-a",
      () => new Promise<void>((_resolve, reject) => (rejectFirst = reject)),
    );
    const executeB = vi.fn(async () => undefined);
    const second = coordinator.register("ssh:one", "host-b", executeB);
    await vi.waitFor(() => expect(rejectFirst).toBeDefined());

    first.dispose();
    rejectFirst?.(new Error("host exited"));
    await second.initialSync;

    expect(executeB).toHaveBeenCalledOnce();
  });

  it("does not spin on an ordinary failure and retries on the next real trigger", async () => {
    const execute = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("remote unavailable"))
      .mockResolvedValue(undefined);
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();

    const registration = coordinator.register("ssh:one", "host-a", execute);
    await expect(registration.initialSync).rejects.toThrow("remote unavailable");
    expect(execute).toHaveBeenCalledOnce();

    await coordinator.requestAll("personal-config");
    expect(execute).toHaveBeenCalledTimes(2);
  });
});

describe("Provider Provisioning lane 查询与重试", () => {
  it("设备没有 lane 时返回 none", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();

    await expect(coordinator.getLaneStatus("server-1")).resolves.toEqual({ lane: "none" });
    await expect(coordinator.retry("server-1")).resolves.toEqual({ lane: "none" });
  });

  it("执行完成后按设备返回最近结果", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator({ now: () => 1234 });
    const registration = coordinator.register(
      "ssh:one",
      "host-a",
      vi.fn(async () => undefined),
      "server-1",
    );
    await registration.initialSync;

    await expect(coordinator.getLaneStatus("server-1")).resolves.toEqual({
      lane: "present",
      running: false,
      lastResult: { at: 1234, outcome: "success" },
    });
  });

  it("waitForIdle 等执行结束再读取，不等时直接报 running", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator({ now: () => 1 });
    let finish: (() => void) | undefined;
    const registration = coordinator.register(
      "ssh:one",
      "host-a",
      () => new Promise<void>((resolve) => (finish = resolve)),
      "server-1",
    );
    await vi.waitFor(() => expect(finish).toBeDefined());

    await expect(coordinator.getLaneStatus("server-1")).resolves.toEqual({
      lane: "present",
      running: true,
    });

    const waiting = coordinator.getLaneStatus("server-1", { waitForIdle: true });
    finish?.();
    await registration.initialSync;
    await expect(waiting).resolves.toEqual({
      lane: "present",
      running: false,
      lastResult: { at: 1, outcome: "success" },
    });
  });

  it("只记录固定阶段码，不透传远端自由文本", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator({ now: () => 7 });
    const registration = coordinator.register(
      "ssh:one",
      "host-a",
      async () => {
        throw new ProviderProvisioningExecutionError("远端返回了私密文本", "target-write-failed");
      },
      "server-1",
    );
    await expect(registration.initialSync).rejects.toThrow("远端返回了私密文本");

    await expect(coordinator.getLaneStatus("server-1")).resolves.toEqual({
      lane: "present",
      running: false,
      lastResult: { at: 7, outcome: "failed", errorCode: "target-write-failed" },
    });
  });

  it("普通失败记成 host-execution-failed", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator({ now: () => 9 });
    const registration = coordinator.register(
      "ssh:one",
      "host-a",
      async () => {
        throw new Error("boom");
      },
      "server-1",
    );
    await expect(registration.initialSync).rejects.toThrow("boom");

    await expect(coordinator.getLaneStatus("server-1")).resolves.toEqual({
      lane: "present",
      running: false,
      lastResult: { at: 9, outcome: "failed", errorCode: "host-execution-failed" },
    });
  });

  it("retry 推进代际并以 user-retry 触发一次同步", async () => {
    const triggers: string[] = [];
    const coordinator = new ProviderProvisioningEnvironmentCoordinator({ now: () => 2 });
    const registration = coordinator.register(
      "ssh:one",
      "host-a",
      async (trigger) => {
        triggers.push(trigger);
      },
      "server-1",
    );
    await registration.initialSync;

    await expect(coordinator.retry("server-1")).resolves.toEqual({
      lane: "present",
      running: false,
      lastResult: { at: 2, outcome: "success" },
    });
    expect(triggers).toEqual(["environment-online", "user-retry"]);
  });

  it("同一设备跨 lane 都能查到，不同设备互不命中", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();
    await Promise.all([
      coordinator
        .register("ssh:one", "host-a", vi.fn(async () => undefined), "server-1")
        .initialSync,
      coordinator
        .register("docker:one", "host-b", vi.fn(async () => undefined), "server-1")
        .initialSync,
      coordinator
        .register("ssh:two", "host-c", vi.fn(async () => undefined), "server-2")
        .initialSync,
    ]);

    await expect(coordinator.getLaneStatus("server-1")).resolves.toMatchObject({
      lane: "present",
    });
    await expect(coordinator.getLaneStatus("server-3")).resolves.toEqual({ lane: "none" });
  });

  it("未登记设备的 lane 不受其它设备注册影响", async () => {
    const coordinator = new ProviderProvisioningEnvironmentCoordinator();
    const execute = vi.fn(async () => undefined);
    await coordinator.register("ssh:one", "host-a", execute, "server-1").initialSync;

    await coordinator.retry("server-2");
    expect(execute).toHaveBeenCalledOnce();
  });
});
