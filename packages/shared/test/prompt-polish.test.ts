// prompt-polish 契约层测试：strict 校验、roleId 白名单、错误码表完整性。
import { describe, expect, it } from "vitest";
import {
  PROMPT_POLISH_PATH,
  PROMPT_POLISH_ERRORS,
  promptPolishErrorDetail,
  promptPolishRequestSchema,
} from "../src/prompt-polish.js";

describe("prompt-polish 请求 schema", () => {
  const valid = { prompt: "帮我写周报", roleId: "general" };

  it("接受最小合法请求", () => {
    expect(promptPolishRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("接受可选 threadId / agentId", () => {
    expect(
      promptPolishRequestSchema.safeParse({ ...valid, threadId: "t1", agentId: "a1" }).success,
    ).toBe(true);
  });

  it("拒绝多余字段（strict）", () => {
    expect(promptPolishRequestSchema.safeParse({ ...valid, extra: 1 }).success).toBe(false);
  });

  it("拒绝空白 prompt 与超长 prompt", () => {
    expect(promptPolishRequestSchema.safeParse({ ...valid, prompt: "   " }).success).toBe(false);
    expect(
      promptPolishRequestSchema.safeParse({ ...valid, prompt: "a".repeat(12001) }).success,
    ).toBe(false);
  });

  it("拒绝白名单外的 roleId", () => {
    expect(
      promptPolishRequestSchema.safeParse({ ...valid, roleId: "hacker" }).success,
    ).toBe(false);
  });

  it("路径常量挂 /api 前缀（自动进入共享令牌闸门）", () => {
    expect(PROMPT_POLISH_PATH).toBe("/api/prompt-polish");
  });
});

describe("prompt-polish 错误码表", () => {
  it("覆盖规格全部 13 行且字段完整", () => {
    const codes = [
      "INVALID_PROMPT",
      "INVALID_POLISH_ROLE",
      "INVALID_POLISH_CONTEXT",
      "EMPTY_POLISH_RESULT",
      "POLISH_MODEL_NOT_CONFIGURED",
      "POLISH_MODEL_UNSUPPORTED",
      "POLISH_CREDENTIAL_UNAVAILABLE",
      "POLISH_AUTH_FAILED",
      "PROMPT_POLISH_TIMEOUT",
      "PROMPT_POLISH_FAILED",
      "PROMPT_POLISH_RATE_LIMITED",
      "UNAUTHENTICATED",
      "INVALID_REQUEST",
    ];
    for (const code of codes) {
      expect(PROMPT_POLISH_ERRORS[code], code).toBeDefined();
      const detail = promptPolishErrorDetail(code);
      expect(detail.errorCode).toMatch(/^OA\.\d{8}$/u);
      expect(detail.httpStatus).toBeGreaterThan(0);
      expect(detail.message.length).toBeGreaterThan(0);
      expect(detail.reason.length).toBeGreaterThan(0);
      expect(detail.suggestion.length).toBeGreaterThan(0);
    }
  });

  it("未知 code 回落 PROMPT_POLISH_FAILED", () => {
    expect(promptPolishErrorDetail("NO_SUCH_CODE").errorCode).toBe(
      PROMPT_POLISH_ERRORS.PROMPT_POLISH_FAILED.errorCode,
    );
  });

  it("关键映射正确（401/409/429/504）", () => {
    expect(promptPolishErrorDetail("POLISH_AUTH_FAILED").httpStatus).toBe(401);
    expect(promptPolishErrorDetail("POLISH_MODEL_NOT_CONFIGURED").httpStatus).toBe(409);
    expect(promptPolishErrorDetail("PROMPT_POLISH_RATE_LIMITED").httpStatus).toBe(429);
    expect(promptPolishErrorDetail("PROMPT_POLISH_TIMEOUT").httpStatus).toBe(504);
    expect(promptPolishErrorDetail("POLISH_MODEL_NOT_CONFIGURED").errorCode).toBe("OA.04000010");
    expect(promptPolishErrorDetail("INVALID_REQUEST").errorCode).toBe("OA.04001001");
    expect(promptPolishErrorDetail("UNAUTHENTICATED").errorCode).toBe("OA.05012001");
  });
});
