import { describe, expect, it, vi } from "vitest";
import {
  createSitesApi,
  readSitesServiceConfig,
  SITE_BASE_URL_ENV_KEY,
  SITE_TOKEN_ENV_KEY,
  type SitesServiceConfig,
} from "../../src/server/api.ts";

const ORIGIN = "https://sites.example.com";
const config = (patch: Partial<SitesServiceConfig> = {}): SitesServiceConfig => ({
  origin: ORIGIN,
  token: "t0ken",
  ...patch,
});

function api(
  response: () => Response | Promise<Response>,
  resolved: SitesServiceConfig | null = config(),
) {
  const fetch = vi.fn(
    async (_url: string | URL | Request, _init?: RequestInit) => response(),
  );
  return {
    fetch,
    call: createSitesApi({
      resolveConfig: () => resolved ?? undefined,
      appVersion: "3.16.2",
      fetch: fetch as never,
      timeoutMs: 1000,
    }),
  };
}

const envelope = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("readSitesServiceConfig", () => {
  it("is unconfigured without a base URL", () => {
    expect(readSitesServiceConfig({})).toBeUndefined();
    expect(readSitesServiceConfig({ [SITE_BASE_URL_ENV_KEY]: "   " })).toBeUndefined();
  });

  it("only accepts http(s) base URLs", () => {
    expect(readSitesServiceConfig({ [SITE_BASE_URL_ENV_KEY]: "ftp://sites" })).toBeUndefined();
    expect(readSitesServiceConfig({ [SITE_BASE_URL_ENV_KEY]: "not a url" })).toBeUndefined();
  });

  it("normalizes the base URL and keeps an optional token", () => {
    expect(
      readSitesServiceConfig({
        [SITE_BASE_URL_ENV_KEY]: " https://sites.example.com/base/ ",
        [SITE_TOKEN_ENV_KEY]: " secret ",
      }),
    ).toEqual({ origin: "https://sites.example.com/base", token: "secret" });
    expect(
      readSitesServiceConfig({ [SITE_BASE_URL_ENV_KEY]: "http://127.0.0.1:8080" }),
    ).toEqual({ origin: "http://127.0.0.1:8080" });
  });
});

describe("createSitesApi", () => {
  it("does not send anything when no deployment service is configured", async () => {
    const { fetch, call } = api(() => envelope({ code: 0 }), null);
    await expect(call("GET", "/api/v1/sites")).resolves.toEqual({
      error: { reason: "unconfigured" },
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends the bearer token and app version and returns data", async () => {
    const { fetch, call } = api(() =>
      envelope({ code: 0, msg: "", data: { id: "1" }, logid: "l" }),
    );
    await expect(call("PATCH", "/api/v1/sites/1", { name: "a" })).resolves.toEqual({
      data: { id: "1" },
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${ORIGIN}/api/v1/sites/1`);
    expect(init).toMatchObject({
      method: "PATCH",
      body: '{"name":"a"}',
      redirect: "manual",
      headers: {
        Authorization: "Bearer t0ken",
        "X-Quin-App-Version": "3.16.2",
        "Content-Type": "application/json",
      },
    });
  });

  it("omits the token and version headers when they are not configured", async () => {
    const fetch = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        envelope({ code: 0, data: null }),
    );
    const call = createSitesApi({
      resolveConfig: () => ({ origin: ORIGIN }),
      fetch: fetch as never,
      timeoutMs: 1000,
    });
    await expect(call("GET", "/api/v1/sites")).resolves.toEqual({ data: null });
    const [, init] = fetch.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(headers).toEqual({ Accept: "application/json" });
  });

  it("returns null data when a DELETE succeeds without a body field", async () => {
    const { fetch, call } = api(() => envelope({ code: 0, msg: "", logid: "l" }));
    await expect(call("DELETE", "/api/v1/sites/1")).resolves.toEqual({ data: null });
    const [, init] = fetch.mock.calls[0];
    expect(init).toMatchObject({ method: "DELETE" });
    expect(init).not.toHaveProperty("body");
  });

  it("maps business errors, 401, bad bodies and network failures", async () => {
    await expect(
      api(() => envelope({ code: 3601, msg: "not found", data: null, logid: "abc" }, 404)).call(
        "GET",
        "/x",
      ),
    ).resolves.toEqual({ error: { code: 3601, logid: "abc" } });
    await expect(
      api(() => new Response(null, { status: 401 })).call("GET", "/x"),
    ).resolves.toEqual({ error: { reason: "unauthenticated" } });
    await expect(
      api(() => new Response("<html>", { status: 502 })).call("GET", "/x"),
    ).resolves.toEqual({ error: { reason: "bad_response" } });
    await expect(
      api(() => new Response(null, { status: 302 })).call("GET", "/x"),
    ).resolves.toEqual({ error: { reason: "bad_response" } });
    await expect(
      api(() => {
        throw new TypeError("fetch failed");
      }).call("GET", "/x"),
    ).resolves.toEqual({ error: { reason: "network" } });
  });

  it("reads the environment on every call, so a fix applies without a restart", async () => {
    const env: Record<string, string | undefined> = {};
    const fetch = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        envelope({ code: 0, data: { ok: true } }),
    );
    const call = createSitesApi({
      resolveConfig: () => readSitesServiceConfig(env),
      fetch: fetch as never,
      timeoutMs: 1000,
    });
    await expect(call("GET", "/api/v1/sites")).resolves.toEqual({
      error: { reason: "unconfigured" },
    });
    env[SITE_BASE_URL_ENV_KEY] = ORIGIN;
    env[SITE_TOKEN_ENV_KEY] = "later";
    await expect(call("GET", "/api/v1/sites")).resolves.toEqual({ data: { ok: true } });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
