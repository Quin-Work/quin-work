import { describe, expect, it, vi } from "vitest";
import { prepareRemoteWorkspaceIdentity } from "../src/host/remoteWorkspacePreparation.js";

function createFileService(readdir: (input: { path: string }) => Promise<unknown>) {
  return { readdir } as unknown as Parameters<typeof prepareRemoteWorkspaceIdentity>[0];
}

const baseInput = {
  workspacePath: "/home/dev/project",
  stableWorkspaceIdentity: "remote:server:s1:/home/dev/project",
};

describe("prepareRemoteWorkspaceIdentity", () => {
  it("读取目录成功后登记身份，并在远端校验目标目录的遍历权限（路径保留末尾 /.）", async () => {
    const readdir = vi.fn().mockResolvedValue([]);
    const bind = vi.fn().mockResolvedValue(undefined);

    await prepareRemoteWorkspaceIdentity(createFileService(readdir), baseInput, bind);

    expect(readdir).toHaveBeenCalledWith({ path: "/home/dev/project/." });
    expect(bind).toHaveBeenCalledTimes(1);
    expect(bind.mock.calls[0]![0]).toMatchObject(baseInput);
  });

  it("目录不存在或不可访问时转成不可用错误，且不登记身份", async () => {
    for (const code of ["ENOENT", "ENOTDIR", "EACCES", "EPERM", "ELOOP"]) {
      const bind = vi.fn();
      const readdir = vi.fn().mockRejectedValue(Object.assign(new Error("nope"), { code }));

      await expect(
        prepareRemoteWorkspaceIdentity(createFileService(readdir), baseInput, bind),
      ).rejects.toMatchObject({
        code: "remote-workspace-directory-unavailable",
        retryable: false,
      });
      expect(bind).not.toHaveBeenCalled();
    }
  });

  it("网络/协议错误保持原语义，不能据此判断远端目录已被删除", async () => {
    const bind = vi.fn();
    const networkError = Object.assign(new Error("socket hang up"), { code: "ECONNRESET" });

    await expect(
      prepareRemoteWorkspaceIdentity(
        createFileService(vi.fn().mockRejectedValue(networkError)),
        baseInput,
        bind,
      ),
    ).rejects.toBe(networkError);
    expect(bind).not.toHaveBeenCalled();
  });

  it("超过截止时间报可重试的 unresponsive 错误，并放弃本次登记", async () => {
    const bind = vi.fn();
    const never = new Promise<unknown>(() => {});

    await expect(
      prepareRemoteWorkspaceIdentity(createFileService(() => never), baseInput, bind, {
        timeoutMs: 10,
      }),
    ).rejects.toMatchObject({
      code: "remote-workspace-directory-unresponsive",
      retryable: true,
    });
    expect(bind).not.toHaveBeenCalled();
  });

  it("同一连接同一路径的在途读取复用它，返回后不缓存结果", async () => {
    let resolveRead: ((value: unknown) => void) | undefined;
    const readdir = vi.fn(
      () =>
        new Promise<unknown>((resolve) => {
          resolveRead = resolve;
        }),
    );
    const fileService = createFileService(readdir);

    const first = prepareRemoteWorkspaceIdentity(fileService, baseInput);
    const second = prepareRemoteWorkspaceIdentity(fileService, baseInput);
    expect(readdir).toHaveBeenCalledTimes(1);

    resolveRead?.([]);
    await Promise.all([first, second]);
    expect(readdir).toHaveBeenCalledTimes(1);

    // 不缓存结果：下一次调用重新发起远端读取。
    resolveRead = undefined;
    const third = prepareRemoteWorkspaceIdentity(fileService, baseInput);
    expect(readdir).toHaveBeenCalledTimes(2);
    resolveRead?.([]);
    await third;
  });

  it("不同连接（不同 File Service 实例）各自发起读取", async () => {
    const readdir = vi.fn().mockResolvedValue([]);

    await Promise.all([
      prepareRemoteWorkspaceIdentity(createFileService(readdir), baseInput),
      prepareRemoteWorkspaceIdentity(createFileService(readdir), baseInput),
    ]);

    expect(readdir).toHaveBeenCalledTimes(2);
  });

  it("调用方已取消时直接抛出取消错误，不发远端读取", async () => {
    const readdir = vi.fn().mockResolvedValue([]);
    const controller = new AbortController();
    controller.abort(new Error("canceled"));

    await expect(
      prepareRemoteWorkspaceIdentity(createFileService(readdir), {
        ...baseInput,
        signal: controller.signal,
      }),
    ).rejects.toThrow("canceled");
    expect(readdir).not.toHaveBeenCalled();
  });
});
