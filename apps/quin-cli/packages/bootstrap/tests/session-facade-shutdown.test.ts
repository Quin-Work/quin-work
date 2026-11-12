import { describe, expect, it, vi } from "vitest";
import { closeSessionResources } from "../src/app/session-facade.js";

/**
 * 会话资源关闭（D3）：从「有界失败」改为「真实完成」。
 *
 * 旧实现给每个资源套 6 秒 deadline，超时后继续往下走——借用者会在 store 已被释放的情况下
 * 继续收尾。现在改为无界等待，外层进程预算兜底（desktop 的 disposeHostProcessAndWait
 * 有 3.5s 强杀），关闭链只负责把每个资源的真实结果收齐。
 */
function logger() {
  return { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() } as never;
}

describe("session resources close", () => {
  it("并行关闭全部资源，任何一个都不跳过", async () => {
    const order: string[] = [];
    await closeSessionResources({
      beginShutdown: () => order.push("begin"),
      closeBrowserSession: async () => {
        order.push("browser");
      },
      closeExecution: async () => {
        order.push("execution");
      },
      closeMcp: async () => {
        order.push("mcp");
      },
      closeSessionStore: () => order.push("store"),
      logger: logger(),
    });

    expect(order[0]).toBe("begin");
    expect(order).toContain("browser");
    expect(order).toContain("execution");
    expect(order).toContain("mcp");
    // store 必须在所有资源之后关闭：借用者仍可能持有它。
    expect(order.at(-1)).toBe("store");
  });

  it("等待真正完成，不因耗时长而提前返回", async () => {
    let finished = false;
    await closeSessionResources({
      beginShutdown: () => {},
      closeBrowserSession: async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        finished = true;
      },
      closeSessionStore: () => {},
      logger: logger(),
    });

    expect(finished).toBe(true);
  });

  it("资源失败聚合为 AggregateError，且不吞掉其它资源的关闭", async () => {
    const closed: string[] = [];
    await expect(
      closeSessionResources({
        beginShutdown: () => {},
        closeBrowserSession: async () => {
          closed.push("browser");
        },
        closeExecution: async () => {
          throw new Error("execution failed");
        },
        closeMcp: async () => {
          closed.push("mcp");
        },
        closeSessionStore: () => closed.push("store"),
        logger: logger(),
      }),
    ).rejects.toBeInstanceOf(AggregateError);

    expect(closed).toEqual(expect.arrayContaining(["browser", "mcp", "store"]));
  });

  it("beginShutdown 失败不阻断后续资源释放", async () => {
    const closed: string[] = [];
    // beginShutdown 的失败会和资源失败一起进 AggregateError，但资源仍必须被释放。
    await expect(
      closeSessionResources({
        beginShutdown: () => {
          throw new Error("admission failed");
        },
        closeBrowserSession: async () => {
          closed.push("browser");
        },
        closeSessionStore: () => closed.push("store"),
        logger: logger(),
      }),
    ).rejects.toBeInstanceOf(AggregateError);

    expect(closed).toEqual(expect.arrayContaining(["browser", "store"]));
  });
});
