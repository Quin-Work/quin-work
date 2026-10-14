import assert from "node:assert/strict";
import test from "node:test";
import {
  captureCuaPermissionReturnRecovery,
  claimCuaPermissionReturnRecovery,
  completeCuaPermissionReturnRecovery,
  createCuaPermissionReturnRecoveryState,
  isCuaPermissionReturnRecoveryCurrent,
  isLuanCuaToolName,
  markCuaPermissionOnboardingOpened,
  shouldRestartHelperAfterCuaPermissionReturn,
} from "../src/lib/cuaPermissionAction.js";

/**
 * cua 权限动作模块的三段契约：工具名识别、授权返回后是否重启 Helper、授权返回恢复状态机。
 *
 * 三段都靠窄条件放行、宽条件拒绝，边界被无声改坏的后果各不相同：工具名识别放宽会让普通
 * 工具走进 cua 渲染器，收紧会让 main 带 namespace 前缀的 cua 工具退化成 fallback；重启判定
 * 放宽会在权限未真正授予时轮换 Helper 凭据，收紧会让授权后 Helper 一直停在旧权限上；
 * 恢复状态机放宽（丢掉 generation/epoch/pending 任一守卫）会让旧 workspace 的迟到回调清掉
 * 新 workspace 的授权事件，或让同一次授权被重复消费。所以下面按「合法基准先通过，再改单一
 * 字段验证拒绝」的顺序钉住真实口径。
 */

type CuaSettingsResult = Parameters<typeof shouldRestartHelperAfterCuaPermissionReturn>[0];

/** 合法基准形状（main 已确认整组设置页返回且带回 session 身份）；只覆盖待测字段。 */
function cuaSettingsResult(overrides: Record<string, unknown> = {}): CuaSettingsResult {
  return {
    success: true,
    returnedFromSettings: true,
    sessionId: "session-1",
    ...overrides,
  } as unknown as CuaSettingsResult;
}

test("工具名识别的基准：归一化后的精确名与两种 MCP namespace 前缀全部识别为 cua", () => {
  const accepted = [
    "computer-use",
    "COMPUTER-USE",
    "  Computer_Use  ",
    "mcp__computer-use__screenshot",
    "mcp__plugin_luan-cua_computer-use__screenshot",
    "mcp__plugin-luan_cua-computer-use__screenshot",
  ];
  for (const name of accepted) {
    assert.equal(isLuanCuaToolName(name), true, name);
  }
});

test("非 cua server 与空值一律不识别（避免其他 MCP 工具走进 cua 渲染器）", () => {
  const rejected = [
    "mcp__browser-use__click",
    "mcp__android-emulator__tap",
    "computer",
    "computeruse",
    "",
    "   ",
  ];
  for (const name of rejected) {
    assert.equal(isLuanCuaToolName(name), false, name);
  }
  assert.equal(isLuanCuaToolName(null), false);
  assert.equal(isLuanCuaToolName(undefined), false);
});

test("识别口径是子串包含而非 server 段相等：含 computer-use 的普通键也会命中（记录现状）", () => {
  // 注释说明 includes 是为了兼容 main 两种 namespace 前缀而刻意放宽的；代价是普通子串同样命中。
  // 这里如实钉住，避免以后误以为它按 server 段解析过。
  assert.equal(isLuanCuaToolName("use-computer-use-impostor"), true);
  assert.equal(isLuanCuaToolName("notcomputer-use"), true);
  assert.equal(isLuanCuaToolName("computer_use_extra"), true);
});

test("重启判定的基准：success + returnedFromSettings + 非空 sessionId 才重启（旧版 main 缺字段也重启）", () => {
  assert.equal(shouldRestartHelperAfterCuaPermissionReturn(cuaSettingsResult()), true);
  assert.equal(
    shouldRestartHelperAfterCuaPermissionReturn(
      cuaSettingsResult({ restartHelperAfterReturn: true }),
    ),
    true,
  );
});

test("重启判定的负例：成功、返回观测、session 身份任一缺失都不重启", () => {
  const cases: Array<Record<string, unknown>> = [
    { success: false },
    { returnedFromSettings: false },
    { returnedFromSettings: undefined },
    { sessionId: undefined },
    { sessionId: "" },
    { sessionId: 42 },
  ];
  for (const overrides of cases) {
    assert.equal(
      shouldRestartHelperAfterCuaPermissionReturn(cuaSettingsResult(overrides)),
      false,
      JSON.stringify(overrides),
    );
  }
  assert.equal(shouldRestartHelperAfterCuaPermissionReturn(null), false);
  assert.equal(shouldRestartHelperAfterCuaPermissionReturn(undefined), false);
});

test("重启判定的边界：只有字面 false 抑制重启，sessionId 只校验非空字符串（全空白也算有效）", () => {
  assert.equal(
    shouldRestartHelperAfterCuaPermissionReturn(
      cuaSettingsResult({ restartHelperAfterReturn: false }),
    ),
    false,
  );
  // ABI 之外但真实会出现的形状：判定是 !== false，而不是取反真值，所以 null/0/空串不构成抑制信号。
  for (const value of [null, 0, ""]) {
    assert.equal(
      shouldRestartHelperAfterCuaPermissionReturn(
        cuaSettingsResult({ restartHelperAfterReturn: value }),
      ),
      true,
      JSON.stringify(value),
    );
  }
  // sessionId 走 length > 0 而非 trim：全空白被当成有效身份。
  assert.equal(
    shouldRestartHelperAfterCuaPermissionReturn(cuaSettingsResult({ sessionId: "   " })),
    true,
  );
  // canceled 不参与判定：授权被取消但同时观察到返回，仍按返回处理。
  assert.equal(
    shouldRestartHelperAfterCuaPermissionReturn(cuaSettingsResult({ canceled: true })),
    true,
  );
});

test("恢复状态的基准：epoch 归零、未开始，generation 全局单调唯一且默认 contextKey 为空串", () => {
  const first = createCuaPermissionReturnRecoveryState("ws-A");
  const second = createCuaPermissionReturnRecoveryState("ws-B");
  const defaults = createCuaPermissionReturnRecoveryState();
  assert.equal(first.contextKey, "ws-A");
  assert.equal(first.epoch, 0);
  assert.equal(first.pending, false);
  assert.equal(first.automaticAttempted, false);
  assert.equal(defaults.contextKey, "");
  assert.ok(second.generation > first.generation, "generation 必须严格递增");
  assert.ok(defaults.generation > second.generation, "generation 必须严格递增");
  // 每个 state 的局部 epoch 都从 0 起，只有 generation/contextKey 能区分身份。
  assert.equal(first.epoch, second.epoch);
});

test("未打开授权页前不发放 claim：capture 与 claim 都返回 null 且不改动状态", () => {
  const state = createCuaPermissionReturnRecoveryState("ws-A");
  assert.equal(captureCuaPermissionReturnRecovery(state), null);
  assert.equal(claimCuaPermissionReturnRecovery(state), null);
  assert.equal(state.epoch, 0);
  assert.equal(state.pending, false);
  assert.equal(state.automaticAttempted, false);
});

test("打开授权页后 claim 单次发放：capture 无副作用，首个 claim 之后 claim 返回 null", () => {
  const state = createCuaPermissionReturnRecoveryState("ws-A");
  const opened = markCuaPermissionOnboardingOpened(state);
  assert.equal(state.epoch, 1);
  assert.equal(state.pending, true);
  assert.equal(state.automaticAttempted, false);

  const captured = captureCuaPermissionReturnRecovery(state);
  assert.ok(captured !== null);
  // capture 只读：不消耗自动名额，重复 capture 仍可用。
  assert.equal(state.automaticAttempted, false);
  assert.equal(captureCuaPermissionReturnRecovery(state)?.epoch, 1);
  assert.equal(captured.state, state);
  assert.equal(captured.generation, opened.generation);
  assert.equal(captured.contextKey, "ws-A");
  assert.equal(captured.epoch, 1);

  const claimed = claimCuaPermissionReturnRecovery(state);
  assert.ok(claimed !== null);
  assert.equal(claimed.epoch, 1);
  assert.equal(state.automaticAttempted, true);
  assert.equal(claimCuaPermissionReturnRecovery(state), null);
});

test("重启失败不清 pending：自动名额已耗尽，但 capture 仍给出可手动完成的 claim", () => {
  const state = createCuaPermissionReturnRecoveryState("ws-A");
  markCuaPermissionOnboardingOpened(state);
  const claim = claimCuaPermissionReturnRecovery(state);
  assert.ok(claim !== null);

  completeCuaPermissionReturnRecovery(claim, false);
  assert.equal(state.pending, true);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(state, claim), true);

  // 自动路径已用掉（claim 返回 null），手动手持 claim 仍能走到完成。
  assert.equal(claimCuaPermissionReturnRecovery(state), null);
  const manual = captureCuaPermissionReturnRecovery(state);
  assert.ok(manual !== null);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(state, manual), true);
  completeCuaPermissionReturnRecovery(manual, true);
  assert.equal(state.pending, false);
});

test("旧 claim 不能清除新一轮事件：epoch 前进后旧 claim 完成不生效，新一轮仍可完成", () => {
  const state = createCuaPermissionReturnRecoveryState("ws-A");
  const stale = markCuaPermissionOnboardingOpened(state);
  const fresh = markCuaPermissionOnboardingOpened(state);
  assert.equal(state.epoch, 2);
  assert.equal(fresh.epoch, 2);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(state, stale), false);

  completeCuaPermissionReturnRecovery(stale, true);
  assert.equal(state.pending, true);

  const claim = claimCuaPermissionReturnRecovery(state);
  assert.ok(claim !== null);
  assert.equal(claim.epoch, 2);
  completeCuaPermissionReturnRecovery(claim, true);
  assert.equal(state.pending, false);
});

test("跨 workspace：旧 state 的 claim 只影响发起时的 state，不误清新 state 的同号 epoch", () => {
  const oldState = createCuaPermissionReturnRecoveryState("ws-A");
  const oldClaim = markCuaPermissionOnboardingOpened(oldState);
  const newState = createCuaPermissionReturnRecoveryState("ws-B");
  const newClaim = markCuaPermissionOnboardingOpened(newState);
  // 两个 state 的局部 epoch 同为 1，只有 state 身份 / generation / contextKey 不同。
  assert.equal(oldClaim.epoch, newClaim.epoch);
  assert.notEqual(oldClaim.generation, newClaim.generation);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(newState, oldClaim), false);

  completeCuaPermissionReturnRecovery(oldClaim, true);
  assert.equal(oldState.pending, false);
  assert.equal(newState.pending, true);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(newState, newClaim), true);
  completeCuaPermissionReturnRecovery(newClaim, true);
  assert.equal(newState.pending, false);
});

test("isCurrent 以 state 身份与 pending 为准：结构相同的克隆 state 与已完成事件都不算当前", () => {
  const state = createCuaPermissionReturnRecoveryState("ws-A");
  const claim = markCuaPermissionOnboardingOpened(state);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(state, claim), true);
  // 字段完全相同的克隆不是发起时的那个 state。
  assert.equal(isCuaPermissionReturnRecoveryCurrent({ ...state }, claim), false);

  completeCuaPermissionReturnRecovery(claim, true);
  assert.equal(state.pending, false);
  assert.equal(isCuaPermissionReturnRecoveryCurrent(state, claim), false);
});
