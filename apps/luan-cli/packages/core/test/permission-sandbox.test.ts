import assert from "node:assert/strict";
import test from "node:test";
import { SANDBOX_PROFILE_PRESETS } from "@luan/contracts";
import { PermissionService, defaultPermissionConfig } from "../src/permission/service.js";

/**
 * 沙箱档位在权限判定里的落点（PRD-Luan-Work.md FR-6.5 / FR-6.6）。
 *
 * 判定矩阵本身另有测试（`permission-matrix.test.ts`）；这里只钉**档位这一层**的四件事：
 *   ① 只读档下声明会写的工具被拒，且理由对用户可读、规则号可审计；
 *   ② 只读档下只读工具照常走原有判定（档位不能顺手把只读工具也拦了）；
 *   ③ 默认档位（`workspace-write`）不改变任何既有行为——默认不等于收紧；
 *   ④ **档位是硬约束**：`yolo` 模式与一条 always-allow 规则都越不过它。
 *      没有第 ④ 条，"只读档"在实操里随时能被放宽，等于没有。
 */

const context = (overrides: Record<string, unknown> = {}) =>
  ({ input: {}, mode: "build", riskLevel: "low", toolName: "Write", ...overrides }) as never;

function decide(
  capability: Record<string, unknown>,
  options: {
    config?: Partial<typeof defaultPermissionConfig>;
    context?: Record<string, unknown>;
    projectRules?: unknown;
  } = {},
) {
  const service = new PermissionService({
    ...defaultPermissionConfig,
    ...options.config,
  });
  return service.checkPermission(
    context(options.context),
    capability as never,
    (options.projectRules ?? null) as never,
  );
}

test("只读档：声明会写工作区的工具被拒，理由与规则号都可读", () => {
  const result = decide(
    { readOnly: false, sideEffectScope: "workspace" },
    { config: { sandboxProfile: SANDBOX_PROFILE_PRESETS["read-only"] } },
  );
  assert.equal(result.decision, "deny");
  assert.equal(result.allowed, false);
  assert.equal(result.ruleId, "rule.sandbox.filesystem-read-only");
  assert.match(result.reason ?? "", /read-only/);
  assert.match(result.reason ?? "", /Write/, "理由要点名是哪个工具");
});

test("只读档：只读工具不被档位拦（它照常走原有判定）", () => {
  const result = decide(
    { readOnly: true, sideEffectScope: "none" },
    { config: { sandboxProfile: SANDBOX_PROFILE_PRESETS["read-only"] } },
  );
  assert.notEqual(result.ruleId, "rule.sandbox.filesystem-read-only");
});

test("默认档位不改变既有行为：会写的工具照常（默认不等于收紧）", () => {
  const result = decide({ readOnly: false, sideEffectScope: "workspace" });
  assert.notEqual(result.ruleId, "rule.sandbox.filesystem-read-only");
});

test("档位是硬约束：yolo 模式越不过只读档", () => {
  const result = decide(
    { readOnly: false, sideEffectScope: "workspace" },
    {
      config: { sandboxProfile: SANDBOX_PROFILE_PRESETS["read-only"] },
      context: { mode: "yolo" },
    },
  );
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "rule.sandbox.filesystem-read-only");
});

test("档位是硬约束：always-allow 规则越不过只读档", () => {
  const result = decide(
    { readOnly: false, sideEffectScope: "workspace" },
    {
      config: { sandboxProfile: SANDBOX_PROFILE_PRESETS["read-only"] },
      projectRules: { allow: [{ toolName: "Write" }], version: 1 },
    },
  );
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "rule.sandbox.filesystem-read-only");
});

test("只读档：跑命令的工具被拒（无法在工具级证明它只读）", () => {
  const result = decide(
    { readOnly: false, sideEffectScope: "system" },
    { config: { sandboxProfile: SANDBOX_PROFILE_PRESETS["read-only"] } },
  );
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "rule.sandbox.filesystem-read-only");
});

test("严格档（strict）同样拒绝：只读 + 禁网 + 禁进程", () => {
  const result = decide(
    { readOnly: false, sideEffectScope: "workspace" },
    { config: { sandboxProfile: SANDBOX_PROFILE_PRESETS.strict } },
  );
  assert.equal(result.decision, "deny");
});
