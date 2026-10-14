import { describe, expect, it } from "vitest";
import { TEST_QUIN_ENDPOINT_ORIGIN } from "@quin/shared";
import { QUIN_CLIENT_SCENES_URL } from "../src/providers/api/apiEndpoints.js";
import { createNodeApiClient } from "../src/providers/api/nodeApiClient.js";

describe("Quin Work API endpoints", () => {
  it("通过统一 ApiClient 注册并请求 client scenes", async () => {
    const requests: Array<{ headers: Headers; method: string; url: string }> = [];
    const client = createNodeApiClient({
      fetchImpl: async (input, init) => {
        requests.push({
          headers: new Headers(init?.headers),
          method: init?.method ?? "GET",
          url: String(input),
        });
        return new Response('{"code":0,"msg":"","data":[]}', { status: 200 });
      },
      resolveQuinEndpointOrigin: () => TEST_QUIN_ENDPOINT_ORIGIN,
    });

    await client.request(QUIN_CLIENT_SCENES_URL, { method: "GET" });

    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      method: "GET",
      url: `${TEST_QUIN_ENDPOINT_ORIGIN}/api/v1/client/scenes`,
    });
    expect(requests[0]?.headers.get("X-Quin Work-App-Version")).toBeTruthy();
    expect(requests[0]?.headers.get("X-Platform")).toBe(`${process.platform}-${process.arch}`);
    expect(requests[0]?.headers.get("x-request-id")).toBeTruthy();
  });
});
