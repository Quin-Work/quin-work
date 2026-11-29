// 确认弹窗的「挂载后预检」（归档删除三段明细依赖它）：
// 有 prepare 时先禁用确认、由内容层挂载触发一次检查、update 只作用于本次请求。
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useConfirmDialogStore } from "@/store/confirmDialogStore.js";

function reset() {
  useConfirmDialogStore.setState({ pendingRequest: undefined });
}

describe("ConfirmDialog prepare 机制", () => {
  beforeEach(reset);

  it("有 prepare 时确认初始禁用，检查完成后才放开", async () => {
    let release: (() => void) | undefined;
    const pending = useConfirmDialogStore.getState().requestChoice({
      title: "删除",
      prepare: async ({ update }) => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        update({ description: "检查完成", confirmDisabled: false });
      },
    });

    const request = useConfirmDialogStore.getState().pendingRequest!;
    expect(request.confirmDisabled).toBe(true);

    // 检查未完成时点确认无效。
    useConfirmDialogStore.getState().settleChoice("confirm");
    expect(useConfirmDialogStore.getState().pendingRequest).toBeDefined();

    useConfirmDialogStore.getState().startPreparation(request.resolve);
    release?.();
    await Promise.resolve();
    await Promise.resolve();

    const after = useConfirmDialogStore.getState().pendingRequest!;
    expect(after.description).toBe("检查完成");
    expect(after.confirmDisabled).toBe(false);

    useConfirmDialogStore.getState().settleChoice("confirm");
    await expect(pending).resolves.toBe("confirm");
  });

  it("startPreparation 只启动一次（StrictMode 双挂载不重复扫描）", async () => {
    const prepare = vi.fn(async ({ update }: { update: (p: object) => void }) => {
      update({ confirmDisabled: false });
    });
    void useConfirmDialogStore.getState().requestChoice({ title: "t", prepare });
    const identity = useConfirmDialogStore.getState().pendingRequest!.resolve;

    useConfirmDialogStore.getState().startPreparation(identity);
    useConfirmDialogStore.getState().startPreparation(identity);
    await Promise.resolve();

    expect(prepare).toHaveBeenCalledTimes(1);
  });

  it("取消始终可用：检查中也能中止", async () => {
    const pending = useConfirmDialogStore.getState().requestChoice({
      title: "t",
      prepare: () => new Promise<void>(() => {}),
    });
    const identity = useConfirmDialogStore.getState().pendingRequest!.resolve;
    useConfirmDialogStore.getState().startPreparation(identity);

    useConfirmDialogStore.getState().settleChoice("cancel");
    await expect(pending).resolves.toBe("cancel");
  });

  it("没有 prepare 时保持原有行为（立即可确认）", async () => {
    const pending = useConfirmDialogStore.getState().requestChoice({ title: "t" });
    expect(useConfirmDialogStore.getState().pendingRequest!.confirmDisabled).toBeUndefined();
    useConfirmDialogStore.getState().settleConfirmation(true);
    await expect(pending).resolves.toBe("confirm");
  });
});
