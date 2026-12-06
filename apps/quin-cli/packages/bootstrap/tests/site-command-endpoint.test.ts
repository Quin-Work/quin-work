import { createServer, type IncomingMessage, type Server } from "node:http";
import { request as httpRequest } from "node:http";
import type { ExecutionPort, ExecutionRequest } from "@quin/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSiteCommandEndpoint,
  withSiteCommandEnv,
  type SiteCommandEndpoint,
} from "../src/site-command-endpoint/index.js";

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (cleanups.length > 0) await cleanups.pop()?.();
});

interface UpstreamCall {
  method: string;
  path: string;
  headers: IncomingMessage["headers"];
  body: string;
}

async function startUpstream(
  handler?: (call: UpstreamCall) => { status: number; headers?: Record<string, string>; body: string },
): Promise<{ origin: string; calls: UpstreamCall[] }> {
  const calls: UpstreamCall[] = [];
  const server: Server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const call: UpstreamCall = {
      method: req.method ?? "GET",
      path: req.url ?? "/",
      headers: req.headers,
      body: Buffer.concat(chunks).toString("utf8"),
    };
    calls.push(call);
    const reply = handler?.(call) ?? {
      status: 200,
      headers: { "content-type": "application/json", "set-cookie": "drop-me=1" },
      body: JSON.stringify({ code: 0, data: { ok: true } }),
    };
    res.writeHead(reply.status, reply.headers ?? { "content-type": "application/json" });
    res.end(reply.body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("upstream did not bind");
  cleanups.push(() => new Promise<void>((resolve) => server.close(() => resolve())));
  return { origin: `http://127.0.0.1:${address.port}`, calls };
}

function startEndpoint(options: {
  origin?: string;
  token?: string;
}): SiteCommandEndpoint {
  const endpoint = createSiteCommandEndpoint({
    fetch: globalThis.fetch,
    resolveSiteBaseOrigin: () => options.origin,
    resolveSiteToken: () => options.token,
  });
  cleanups.push(() => endpoint.close());
  return endpoint;
}

interface EndpointReply {
  status: number;
  headers: IncomingMessage["headers"];
  body: string;
}

function callEndpoint(
  address: string,
  options: { path: string; method?: string; token?: string; body?: string },
): Promise<EndpointReply> {
  return new Promise((resolve, reject) => {
    const request = httpRequest(
      {
        socketPath: address,
        path: options.path,
        method: options.method ?? "GET",
        headers: {
          ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
          ...(options.body ? { "content-type": "application/json" } : {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () =>
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    request.on("error", reject);
    if (options.body) request.write(options.body);
    request.end();
  });
}

describe("site command endpoint", () => {
  it("未配置部署服务时以 unconfigured 拒绝，而不是连接失败", async () => {
    const endpoint = startEndpoint({});
    const env = await endpoint.envForSession("session-1", { workspacePath: "/workspace" });

    const reply = await callEndpoint(env.QUIN_SITE_ENDPOINT!, {
      path: "/api/v1/sites",
      token: env.QUIN_SITE_ENDPOINT_TOKEN,
    });

    expect(reply.status).toBe(503);
    expect(reply.headers["x-quin-site-endpoint-error"]).toBe("unconfigured");
    expect(reply.body).toContain("QUIN_SITE_BASE_URL");
  });

  it("配置部署服务后补上凭证转发，并丢弃不允许的响应头", async () => {
    const upstream = await startUpstream();
    const endpoint = startEndpoint({ origin: upstream.origin, token: "service-token" });
    const env = await endpoint.envForSession("session-1", { workspacePath: "/workspace" });

    const reply = await callEndpoint(env.QUIN_SITE_ENDPOINT!, {
      path: "/api/v1/sites?limit=100",
      token: env.QUIN_SITE_ENDPOINT_TOKEN,
    });

    expect(reply.status).toBe(200);
    expect(reply.body).toContain('"ok":true');
    expect(reply.headers["set-cookie"]).toBeUndefined();
    expect(upstream.calls).toHaveLength(1);
    expect(upstream.calls[0]?.path).toBe("/api/v1/sites?limit=100");
    expect(upstream.calls[0]?.headers.authorization).toBe("Bearer service-token");
  });

  it("POST 请求体按流转发", async () => {
    const upstream = await startUpstream();
    const endpoint = startEndpoint({ origin: upstream.origin });
    const env = await endpoint.envForSession("session-1", { workspacePath: "/workspace" });

    await callEndpoint(env.QUIN_SITE_ENDPOINT!, {
      path: "/api/v1/sites",
      method: "POST",
      token: env.QUIN_SITE_ENDPOINT_TOKEN,
      body: JSON.stringify({ name: "demo" }),
    });

    expect(upstream.calls[0]?.method).toBe("POST");
    expect(upstream.calls[0]?.body).toBe(JSON.stringify({ name: "demo" }));
    // 调用方没有给凭证时端点不加 authorization。
    expect(upstream.calls[0]?.headers.authorization).toBeUndefined();
  });

  it("未知 token 与越界路径都拒绝", async () => {
    const upstream = await startUpstream();
    const endpoint = startEndpoint({ origin: upstream.origin });
    const env = await endpoint.envForSession("session-1", { workspacePath: "/workspace" });

    const unknownToken = await callEndpoint(env.QUIN_SITE_ENDPOINT!, {
      path: "/api/v1/sites",
      token: "not-a-token",
    });
    expect(unknownToken.status).toBe(403);
    expect(unknownToken.headers["x-quin-site-endpoint-error"]).toBe("invalid");

    const outsideRoute = await callEndpoint(env.QUIN_SITE_ENDPOINT!, {
      path: "/api/v1/other",
      token: env.QUIN_SITE_ENDPOINT_TOKEN,
    });
    expect(outsideRoute.status).toBe(403);
    expect(upstream.calls).toHaveLength(0);
  });

  it("同一 session 复用 token，不同 session 各自独立", async () => {
    const endpoint = startEndpoint({ origin: "http://127.0.0.1:1" });
    const first = await endpoint.envForSession("session-1", { workspacePath: "/w1" });
    const again = await endpoint.envForSession("session-1", { workspacePath: "/w1" });
    const second = await endpoint.envForSession("session-2", { workspacePath: "/w2" });

    expect(again.QUIN_SITE_ENDPOINT_TOKEN).toBe(first.QUIN_SITE_ENDPOINT_TOKEN);
    expect(second.QUIN_SITE_ENDPOINT_TOKEN).not.toBe(first.QUIN_SITE_ENDPOINT_TOKEN);
    expect(second.QUIN_SITE_ENDPOINT).toBe(first.QUIN_SITE_ENDPOINT);
  });

  it("close 之后不再发放 env", async () => {
    const endpoint = startEndpoint({ origin: "http://127.0.0.1:1" });
    await endpoint.envForSession("session-1", { workspacePath: "/w1" });
    await endpoint.close();
    expect(await endpoint.envForSession("session-1", { workspacePath: "/w1" })).toEqual({});
  });
});

describe("withSiteCommandEnv", () => {
  const resolution = async () => ({ QUIN_SITE_ENDPOINT: "pipe", QUIN_SITE_ENDPOINT_TOKEN: "t" });

  function recordingPort(seen: ExecutionRequest[]): ExecutionPort {
    return {
      run: async (request) => {
        seen.push(request);
        return { exitCode: 0, stdout: "", stderr: "" } as never;
      },
    };
  }

  it("给 run 的 env overlay 补上端点地址与 token", async () => {
    const seen: ExecutionRequest[] = [];
    const port = withSiteCommandEnv(recordingPort(seen), resolution);
    await port.run({ shell: "bash", command: "node site.mjs", env: { set: { EXISTING: "1" } } } as never);
    expect(seen[0]?.env?.set).toEqual({
      EXISTING: "1",
      QUIN_SITE_ENDPOINT: "pipe",
      QUIN_SITE_ENDPOINT_TOKEN: "t",
    });
  });

  it("base=empty 的请求不注入，解析失败时照常执行", async () => {
    const seen: ExecutionRequest[] = [];
    const emptyPort = withSiteCommandEnv(recordingPort(seen), resolution);
    await emptyPort.run({ shell: "bash", command: "true", env: { base: "empty" } } as never);
    expect(seen[0]?.env).toEqual({ base: "empty" });

    const failingWarn = vi.fn();
    const failingPort = withSiteCommandEnv(
      recordingPort(seen),
      async () => {
        throw new Error("no endpoint");
      },
      { warn: failingWarn } as never,
    );
    await failingPort.run({ shell: "bash", command: "true" } as never);
    expect(seen[1]?.env).toBeUndefined();
    expect(failingWarn).toHaveBeenCalled();
  });
});
