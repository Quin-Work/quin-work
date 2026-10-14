import assert from "node:assert/strict";
import test from "node:test";

import {
  anchorActionAfterContentChange,
  distanceToBottom,
  historyPrefetchTriggerPx,
  initialFollowing,
  isAtBottom,
  prependScrollAdjustment,
  prependVirtualAnchorAdjustment,
  reconcileFollowingForContentAnchor,
  resolveFollowingAfterScroll,
  shouldAdjustVirtualizerForItemSizeChange,
  shouldShowBackToBottom,
  shouldTriggerLoadOlder,
  timelineKeyboardScrollIntent,
  timelineTouchScrollIntent,
  timelineWheelScrollIntent,
} from "../src/v4/timelineScrollAnchor.js";

/**
 * v4 timeline 底部锚定状态机（纯函数，无 DOM/React 依赖）。
 *
 * 模块头注释给出的核心契约：following 是「用户滚动权」，不是瞬时几何快照——
 * 只有真实用户滚动输入可以改变它，程序化贴底、terminal 折叠和 virtualizer 测高补偿
 * 产生的 scroll 只更新几何账目。断言围绕三件事：
 * 1. 几何量是确定映射，且带夹取（距底不出现负值、矮视口回落到下限）；
 * 2. 布局/程序化来源既不夺权也不复权，用户来源按落点裁决；
 * 3. prepend 锚定是「平移被前插撑高的那段」，应用后锚点回原视口偏移且可重复应用。
 */

const viewport = (scrollTop: number, contentHeight: number, viewportHeight: number) => ({
  scrollTop,
  viewportHeight,
  contentHeight,
});

test("distanceToBottom：距底距离是 scrollTop 的线性映射，内容不足一屏时夹取为 0", () => {
  assert.equal(
    distanceToBottom(viewport(0, 2000, 600)),
    1400,
    "2000 内容 - 600 视口 - 0 scrollTop",
  );
  assert.equal(distanceToBottom(viewport(1400, 2000, 600)), 0, "滚到底部：归零");
  assert.equal(distanceToBottom(viewport(0, 200, 600)), 0, "内容比视口还矮：不产生负距离");

  const samples = [0, 350, 700, 1400];
  const distances = samples.map((top) => distanceToBottom(viewport(top, 2000, 600)));
  assert.deepEqual(distances, [1400, 1050, 700, 0], "确定映射");
  assert.ok(
    distances.every((value, index) => index === 0 || value < distances[index - 1]!),
    "单调递减：scrollTop 越大离底越近",
  );
});

test("isAtBottom：容差是闭区间边界，且默认容差覆盖亚像素落点", () => {
  const remaining48 = viewport(2000 - 600 - 48, 2000, 600);
  assert.equal(isAtBottom(remaining48, 48), true, "剩余距离恰好等于容差：算在底部（闭区间）");
  assert.equal(isAtBottom(remaining48, 47.999), false, "容差略小于剩余距离：不算在底部");

  assert.equal(isAtBottom(viewport(0, 200, 600), 0), true, "内容不足一屏：容差为 0 也是在底部");
  const remainingHalf = viewport(2000 - 600 - 0.5, 2000, 600);
  assert.equal(isAtBottom(remainingHalf), true, "默认容差吃得下 0.5px 亚像素落点");
  assert.equal(isAtBottom(viewport(0, 2000, 600)), false, "离底一整屏：不在底部");
});

test("resolveFollowingAfterScroll：用户滚回底部恢复跟随，用户上滚解除跟随", () => {
  assert.equal(
    resolveFollowingAfterScroll({
      following: false,
      metrics: viewport(1400, 2000, 600),
      source: "user",
    }),
    true,
    "用户手动滚回底部 → 恢复跟随",
  );
  assert.equal(
    resolveFollowingAfterScroll({
      following: true,
      metrics: viewport(0, 2000, 600),
      source: "user",
    }),
    false,
    "用户上滚离底 → 解除跟随",
  );
});

test("resolveFollowingAfterScroll：程序化与布局 scroll 既不夺权也不复权", () => {
  const upscrolledByUser = {
    following: true,
    metrics: viewport(0, 2000, 600),
    source: "user",
  } as const;
  assert.equal(resolveFollowingAfterScroll(upscrolledByUser), false, "基准：用户上滚会解除跟随");

  for (const source of ["programmatic", "layout"] as const) {
    assert.equal(
      resolveFollowingAfterScroll({ ...upscrolledByUser, source }),
      true,
      `${source} scroll 落在离底处，也不得把用户的滚动权判走`,
    );
  }

  const atBottomByUser = {
    following: false,
    metrics: viewport(1400, 2000, 600),
    source: "user",
  } as const;
  assert.equal(resolveFollowingAfterScroll(atBottomByUser), true, "基准：用户落底会恢复跟随");

  for (const source of ["programmatic", "layout"] as const) {
    assert.equal(
      resolveFollowingAfterScroll({ ...atBottomByUser, source }),
      false,
      `${source} 贴底到真实底部，也不得替用户恢复跟随`,
    );
  }
});

test("不变量：用户 scroll 之后的跟随态恒等于「落点是否在底部」", () => {
  for (const scrollTop of [0, 800, 1352, 1400, 2400]) {
    const metrics = viewport(scrollTop, 2000, 600);
    assert.equal(
      resolveFollowingAfterScroll({ following: !isAtBottom(metrics), metrics, source: "user" }),
      isAtBottom(metrics),
      `scrollTop=${scrollTop}`,
    );
  }
});

test("anchorActionAfterContentChange：跟随中贴底、解除后保持，宽度变化时一律保持", () => {
  assert.equal(
    anchorActionAfterContentChange(true),
    "stickToBottom",
    "跟随中：新内容/测高变化都贴底",
  );
  assert.equal(anchorActionAfterContentChange(false), "hold", "已解除跟随：绝不把阅读位置拉回底部");
  assert.equal(
    anchorActionAfterContentChange(true, true),
    "hold",
    "宽度变化会分批测高：跟随中也先按兵不动，避免抖动",
  );
  assert.equal(anchorActionAfterContentChange(false, true), "hold");
});

test("shouldAdjustVirtualizerForItemSizeChange：只补偿视口上方（含边界）的测高变化", () => {
  const base = {
    following: false,
    suppressAdjustment: false,
    contentWidthChanging: false,
    itemEnd: 500,
    scrollTop: 500,
  };
  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange(base),
    true,
    "item 末端正好压在 scrollTop 上：闭区间内需要补偿",
  );
  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange({ ...base, itemEnd: 501 }),
    false,
    "item 落在视口内：用户能看到它，不该悄悄挪滚动位置",
  );
  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange({ ...base, itemEnd: 0 }),
    true,
    "完全在视口上方",
  );

  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange({ ...base, following: true }),
    false,
    "跟随中由底部锚定统一处理",
  );
  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange({ ...base, suppressAdjustment: true }),
    false,
    "显式抑制优先",
  );
  assert.equal(
    shouldAdjustVirtualizerForItemSizeChange({ ...base, contentWidthChanging: true }),
    false,
    "宽度变化分批测高：逐条补偿会形成可见抖动",
  );
});

test("timelineWheelScrollIntent：deltaY 与 scrollTop 同向（负上滚、正下滚、零中性）", () => {
  assert.equal(timelineWheelScrollIntent(-120), "awayFromBottom", "向上滚轮：阅读更早内容");
  assert.equal(timelineWheelScrollIntent(-0), "none", "负零不是上滚");
  assert.equal(timelineWheelScrollIntent(0), "none", "零位移没有意图");
  assert.equal(timelineWheelScrollIntent(0.5), "towardBottom");
  assert.equal(timelineWheelScrollIntent(120), "towardBottom");
});

test("timelineTouchScrollIntent：手指位移与 scrollTop 反向（手指下移读更早内容）", () => {
  assert.equal(
    timelineTouchScrollIntent(100, 130),
    "awayFromBottom",
    "手指下移 → 内容跟着下移 → 露出更早的行",
  );
  assert.equal(timelineTouchScrollIntent(130, 100), "towardBottom", "手指上移 → 靠近底部");
  assert.equal(timelineTouchScrollIntent(100, 100), "none", "没有位移就没有意图");
});

test("timelineKeyboardScrollIntent：方向键映射方向，输入控件内的光标键不属于 timeline 滚动", () => {
  const keyEvent = (key: string, shiftKey = false, editableTarget = false) => ({
    key,
    shiftKey,
    editableTarget,
  });

  for (const key of ["ArrowUp", "PageUp", "Home"]) {
    assert.equal(timelineKeyboardScrollIntent(keyEvent(key)), "awayFromBottom", key);
  }
  for (const key of ["ArrowDown", "PageDown", "End"]) {
    assert.equal(timelineKeyboardScrollIntent(keyEvent(key)), "towardBottom", key);
  }
  assert.equal(timelineKeyboardScrollIntent(keyEvent(" ")), "towardBottom", "空格下翻");
  assert.equal(
    timelineKeyboardScrollIntent(keyEvent(" ", true)),
    "awayFromBottom",
    "Shift+空格上翻",
  );
  assert.equal(timelineKeyboardScrollIntent(keyEvent("Enter")), "none", "非滚动键没有意图");

  assert.equal(
    timelineKeyboardScrollIntent(keyEvent("Home")),
    "awayFromBottom",
    "基准：非编辑目标下 Home 是上滚",
  );
  for (const key of ["Home", "End", "ArrowUp", "ArrowDown", "PageDown", " "]) {
    assert.equal(
      timelineKeyboardScrollIntent(keyEvent(key, false, true)),
      "none",
      `${key} 在输入控件里是移动光标，不是 timeline 滚动`,
    );
    assert.equal(
      timelineKeyboardScrollIntent(keyEvent(key, true, true)),
      "none",
      `${key} 即使带 Shift 也仍属于输入控件`,
    );
  }
});

test("reconcileFollowingForContentAnchor：已捕获的上滚意图在同帧 commit 里也必须让位", () => {
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: false,
      metrics: viewport(1400, 2000, 600),
      lastObservedScrollTop: 1400,
    }),
    true,
    "基准：没有用户输入且落点在底部 → 恢复跟随",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1400, 2000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "awayFromBottom",
    }),
    false,
    "wheel 已发出但 scroll 事件还没派发：几何仍在底部也不能夺回滚动权",
  );
});

test("reconcileFollowingForContentAnchor：没有用户输入时原样保持，程序化回退不算上滚", () => {
  const moved = {
    metrics: viewport(0, 4000, 600),
    lastObservedScrollTop: 1400,
    userScrollIntent: "none",
  } as const;
  assert.equal(
    reconcileFollowingForContentAnchor({ following: true, ...moved }),
    true,
    "virtualizer/折叠造成的远离底部不会解除跟随",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({ following: false, ...moved }),
    false,
    "反过来也不会被自动复权",
  );
});

test("reconcileFollowingForContentAnchor：方向未知或向下时，落底复权、明显回退解除、其余保持", () => {
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: false,
      metrics: viewport(3400, 4000, 600),
      lastObservedScrollTop: 1000,
      userScrollIntent: "towardBottom",
    }),
    true,
    "落点在底部 → 恢复跟随",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1000, 4000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "towardBottom",
    }),
    false,
    "落点比已账目 scrollTop 回退超过容差 → 判为未观察到的上滚",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1400, 4000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "towardBottom",
    }),
    true,
    "回退量在容差内 → 原样保持",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1398, 4000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "towardBottom",
    }),
    true,
    "回退恰好等于默认容差 2px：仍不算上滚（严格小于才判回退）",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1397.9, 4000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "towardBottom",
    }),
    false,
    "刚越过容差一点点就判为上滚",
  );
});

test("reconcileFollowingForContentAnchor：容差可覆盖，省略意图时按未知来源对账", () => {
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1000, 4000, 600),
      lastObservedScrollTop: 1400,
      userScrollIntent: "towardBottom",
      scrollEpsilonPx: 500,
    }),
    true,
    "容差放大到 500px 后，400px 的位移不再算上滚",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: false,
      metrics: viewport(2600, 4000, 600),
      lastObservedScrollTop: 2600,
      userScrollIntent: "towardBottom",
      bottomEpsilonPx: 1000,
    }),
    true,
    "底部容差放大到 1000px：距底 800px 也算落底",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(1000, 4000, 600),
      lastObservedScrollTop: 1400,
    }),
    false,
    "省略意图（按未知来源）：明显回退同样解除跟随",
  );
  assert.equal(
    reconcileFollowingForContentAnchor({
      following: true,
      metrics: viewport(3400, 4000, 600),
      lastObservedScrollTop: 1400,
    }),
    true,
    "省略意图：落点在底部则恢复跟随",
  );
});

test("shouldShowBackToBottom：只在解除跟随且确有内容时显示", () => {
  assert.equal(shouldShowBackToBottom(false, 3), true, "基准：已解除跟随且有行 → 显示");
  assert.equal(shouldShowBackToBottom(false, 0), false, "空会话没有可回的地方");
  assert.equal(shouldShowBackToBottom(true, 3), false, "跟随中本来就在底部，不该显示");
  assert.equal(shouldShowBackToBottom(true, 0), false);
});

test("initialFollowing：会话切换/首次绑定重置为跟随，且不会停在「回到底部」", () => {
  assert.equal(initialFollowing(), true, "打开会话定位到最新消息");
  assert.equal(shouldShowBackToBottom(initialFollowing(), 0), false, "连按钮也不该露出");
});

test("prependVirtualAnchorAdjustment：同一稳定 key 时把锚点复位回原视口偏移", () => {
  const previous = { key: "turn-9", offsetTop: 120, start: 8000 };
  const next = { key: "turn-9", offsetTop: 900, start: 10800 };

  const adjustment = prependVirtualAnchorAdjustment(previous, next, 8000);
  assert.equal(typeof adjustment, "number", "基准：key 稳定且指标有限 → 给出修正量");
  assert.equal(adjustment, 2680);

  const applied = 8000 + adjustment;
  assert.equal(
    applied,
    next.start - previous.offsetTop,
    "不变量：应用后 scrollTop = start - offsetTop",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, next, applied),
    0,
    "幂等：应用后再算一次是空操作",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, next, 8025),
    2680 - 25,
    "线性：实时 scrollTop 每多 1px，修正量少 1px",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, next, 12000),
    2680 - 4000,
    "落点已经在目标下方时给出负修正量（往回拨）",
  );
});

test("prependVirtualAnchorAdjustment：key 不稳或指标非有限时拒绝给出修正量", () => {
  const previous = { key: "turn-9", offsetTop: 120, start: 8000 };
  const next = { key: "turn-9", offsetTop: 900, start: 10800 };
  assert.equal(
    prependVirtualAnchorAdjustment(previous, next, 8000),
    2680,
    "基准：同 key 且指标有限 → 有修正量（下面的 null 才有意义）",
  );

  assert.equal(
    prependVirtualAnchorAdjustment(previous, { ...next, key: "turn-10" }, 8000),
    null,
    "key 变了说明不是同一个锚点",
  );
  assert.equal(
    prependVirtualAnchorAdjustment({ ...previous, offsetTop: Number.NaN }, next, 8000),
    null,
    "锚点偏移不是有限数",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, { ...next, start: Number.NaN }, 8000),
    null,
    "新 measurement 起点不是有限数（例如尚未测量）",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, next, Number.POSITIVE_INFINITY),
    null,
    "实时 scrollTop 不是有限数",
  );
  assert.equal(
    prependVirtualAnchorAdjustment(previous, { ...next, start: Number.POSITIVE_INFINITY }, 8000),
    null,
    "Infinity 同样被拒",
  );
});

test("prependScrollAdjustment：只有真前插才平移，且平移量等于前插撑高的那段", () => {
  const base = {
    prevFirstRowId: 40,
    nextFirstRowId: 20,
    prevTotalSize: 10000,
    nextTotalSize: 12500,
  };
  assert.equal(prependScrollAdjustment(base), 2500, "首行 rowId 变小 = 真前插 → 平移高度增长量");
  assert.equal(
    prependScrollAdjustment({ ...base, nextTotalSize: 15000 }),
    5000,
    "平移量随高度增长线性",
  );
  assert.equal(
    prependScrollAdjustment({ ...base, nextTotalSize: 10000 }),
    null,
    "高度没变：没有可平移量",
  );
  assert.equal(
    prependScrollAdjustment({ ...base, nextTotalSize: 9000 }),
    null,
    "高度反而变小：不产生负平移",
  );
  assert.equal(
    prependScrollAdjustment({ ...base, nextFirstRowId: 40 }),
    null,
    "首行没变：只是重排或替换",
  );
  assert.equal(
    prependScrollAdjustment({ ...base, nextFirstRowId: 60 }),
    null,
    "首行变大是追加，交给底部锚定",
  );
  assert.equal(
    prependScrollAdjustment({ ...base, prevFirstRowId: null }),
    null,
    "首帧没有上一窗口",
  );
  assert.equal(prependScrollAdjustment({ ...base, nextFirstRowId: null }), null, "行被清空");
});

test("historyPrefetchTriggerPx：提前两个视口补页，矮视口回落到 64px 下限", () => {
  assert.equal(historyPrefetchTriggerPx(400), 800, "两屏视口");
  assert.equal(historyPrefetchTriggerPx(32), 64, "恰好踩在下限上");
  assert.equal(historyPrefetchTriggerPx(32.5), 65, "刚过下限就按 2× 视口走");
  assert.equal(historyPrefetchTriggerPx(20), 64, "矮视口被下限抬起来");

  for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(
      historyPrefetchTriggerPx(invalid),
      64,
      `视口高度非法（${String(invalid)}）→ 退回默认阈值`,
    );
  }
  assert.ok(
    historyPrefetchTriggerPx(1000) >= historyPrefetchTriggerPx(500),
    "单调不降：视口越高越早开始补页",
  );
});

test("shouldTriggerLoadOlder：到顶 + 可拉 + 非在途三条同时成立才触发", () => {
  const base = { scrollTop: 0, canLoadOlder: true, loadingOlder: false };
  assert.equal(shouldTriggerLoadOlder(base), true, "基准：到顶且可拉且非在途");
  assert.equal(
    shouldTriggerLoadOlder({ ...base, scrollTop: 64 }),
    true,
    "阈值本身算到顶（闭区间）",
  );
  assert.equal(shouldTriggerLoadOlder({ ...base, scrollTop: 65 }), false, "刚过阈值不触发");
  assert.equal(shouldTriggerLoadOlder({ ...base, loadingOlder: true }), false, "在途不重复拉");
  assert.equal(shouldTriggerLoadOlder({ ...base, canLoadOlder: false }), false, "没有更早的窗口");
  assert.equal(
    shouldTriggerLoadOlder({ ...base, scrollTop: 800, triggerPx: 800 }),
    true,
    "自定义阈值",
  );
  assert.equal(shouldTriggerLoadOlder({ ...base, scrollTop: 801, triggerPx: 800 }), false);

  const triggerPx = historyPrefetchTriggerPx(400);
  assert.equal(
    shouldTriggerLoadOlder({ ...base, scrollTop: triggerPx, triggerPx }),
    true,
    "与预取阈值联动：正好在提前两屏的位置触发",
  );
});
