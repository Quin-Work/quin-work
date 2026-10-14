import type { CuaElementInfo, CuaElementSelector } from "./cuaElementAddressing.js";

/**
 * 元素寻址的**动作组合**（PRD FR-7.5）：等待、点击，都建立在"先找到元素"之上。
 *
 * 为什么单独一层而不是塞进 `windowsCuaCapabilities`：能力层只提供"一次查找"这一个原语，
 * 等待与点击是**策略**（等多久、找不到怎么办、点哪个点）。放在这里既能单测，
 * 也避免能力层继续膨胀。
 *
 * 三条刻意的取舍：
 * - **找不到就吵**：`clickElement` 元素没找到时抛错，绝不"退回点一下屏幕中央"——
 *   静默降级会把一次找不到变成一次真实的误点击；
 * - **等待是轮询**（默认 100ms，最长 15s）：UIA 没有"元素出现"事件可等，
 *   轮询是唯一稳定的做法；超时返回 `undefined` 由调用方决定是报错还是重试；
 * - **点的是元素中心**：与坐标点击共用同一条实现（能力层的 `click`），
 *   所以权限、审计、敏感屏蔽全都自动继承。
 */

export interface CuaElementFinder {
  findElement(selector: CuaElementSelector): Promise<CuaElementInfo | undefined>;
}

export interface CuaPointer {
  click(input: {
    readonly button?: "left" | "right" | undefined;
    readonly double?: boolean | undefined;
    readonly x: number;
    readonly y: number;
  }): Promise<void>;
}

export const DEFAULT_ELEMENT_WAIT_TIMEOUT_MS = 15_000;
export const DEFAULT_ELEMENT_WAIT_POLL_MS = 100;

export async function waitForCuaElement(
  finder: CuaElementFinder,
  input: {
    readonly selector: CuaElementSelector;
    readonly timeoutMs?: number | undefined;
    readonly pollMs?: number | undefined;
    readonly sleep?: ((ms: number) => Promise<void>) | undefined;
    readonly now?: (() => number) | undefined;
  },
): Promise<CuaElementInfo | undefined> {
  const timeoutMs = input.timeoutMs ?? DEFAULT_ELEMENT_WAIT_TIMEOUT_MS;
  const pollMs = input.pollMs ?? DEFAULT_ELEMENT_WAIT_POLL_MS;
  const sleep =
    input.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = input.now ?? Date.now;
  const deadline = now() + Math.max(0, timeoutMs);

  for (;;) {
    const found = await finder.findElement(input.selector);
    if (found !== undefined) return found;
    if (now() >= deadline) return undefined;
    // 别睡过头：最后一轮等待不该超出时限（否则超时要说 15 秒却等了 20 秒）。
    await sleep(Math.min(pollMs, Math.max(0, deadline - now())));
  }
}

export async function clickCuaElement(
  deps: CuaElementFinder & CuaPointer,
  input: {
    readonly selector: CuaElementSelector;
    readonly button?: "left" | "right" | undefined;
    readonly double?: boolean | undefined;
  },
): Promise<CuaElementInfo> {
  const element = await deps.findElement(input.selector);
  if (element === undefined) {
    throw new Error(
      "找不到要点击的元素（坐标兜底请改用 click 并给出 x/y）。选择器没有命中任何可见元素。",
    );
  }
  await deps.click({
    ...(input.button === undefined ? {} : { button: input.button }),
    ...(input.double === undefined ? {} : { double: input.double }),
    x: element.center.x,
    y: element.center.y,
  });
  return element;
}
