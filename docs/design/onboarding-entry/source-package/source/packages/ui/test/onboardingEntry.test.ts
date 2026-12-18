import { describe, expect, it, vi } from "vitest";
import {
  normalizeEnterpriseBaseUrl,
  submitEnterprisePasswordLogin,
} from "@/onboarding/onboardingEnterpriseLogin.js";

describe("enterprise onboarding login", () => {
  it("normalizes bare enterprise hosts to https and localhost to http", () => {
    expect(normalizeEnterpriseBaseUrl("team.example.com")).toEqual({
      ok: true,
      baseUrl: "https://team.example.com",
    });
    expect(normalizeEnterpriseBaseUrl("localhost:8787")).toEqual({
      ok: true,
      baseUrl: "http://localhost:8787",
    });
    expect(normalizeEnterpriseBaseUrl("")).toEqual({ ok: false, reason: "invalid_url" });
  });

  it("submits the address, account, and password to /api/auth/login", async () => {
    const fetch = vi.fn(
      async (
        _url: string,
        _init?: { body?: string; headers?: Record<string, string>; method?: string },
      ) => ({
        headers: { get: () => null },
        json: async () => ({
          token: "session-token",
          user: { displayName: "张三", role: "member", userId: "user-1", username: "zhangsan" },
        }),
        status: 200,
      }),
    );

    const result = await submitEnterprisePasswordLogin({
      baseUrl: "https://team.example.com/",
      fetch,
      password: "secret",
      usernameOrEmail: "zhangsan",
    });

    expect(result).toEqual({
      ok: true,
      baseUrl: "https://team.example.com",
      token: "session-token",
      user: { displayName: "张三", role: "member", userId: "user-1", username: "zhangsan" },
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://team.example.com/api/auth/login",
      expect.objectContaining({
        body: JSON.stringify({ password: "secret", usernameOrEmail: "zhangsan" }),
        method: "POST",
      }),
    );
  });

  it("maps invalid credentials, rate limits, and network failures", async () => {
    const invalid = await submitEnterprisePasswordLogin({
      baseUrl: "https://team.example.com",
      fetch: async () => ({ json: async () => ({ error: "invalid" }), status: 401 }),
      password: "bad",
      usernameOrEmail: "zhangsan",
    });
    expect(invalid).toEqual({ ok: false, kind: "invalid_credentials" });

    const limited = await submitEnterprisePasswordLogin({
      baseUrl: "https://team.example.com",
      fetch: async () => ({
        headers: { get: () => "30" },
        json: async () => ({}),
        status: 429,
      }),
      password: "bad",
      usernameOrEmail: "zhangsan",
    });
    expect(limited).toEqual({ ok: false, kind: "rate_limited", retryAfterSeconds: 30 });

    const unreachable = await submitEnterprisePasswordLogin({
      baseUrl: "https://team.example.com",
      fetch: async () => {
        throw new Error("offline");
      },
      password: "secret",
      usernameOrEmail: "zhangsan",
    });
    expect(unreachable).toEqual({ ok: false, kind: "unreachable" });
  });
});
