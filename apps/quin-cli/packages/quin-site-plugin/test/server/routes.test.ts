import { describe, expect, it } from "vitest";
import { resourcePath } from "../../src/server/routes.ts";

const SITE = "1978123456789012480";
const DEP = "1978123456789012481";

describe("resourcePath", () => {
  it.each([
    ["quin-site://usage", "/api/v1/sites/usage"],
    ["quin-site://plans", "/api/v1/sites/plans"],
    ["quin-site://sites", "/api/v1/sites"],
    ["quin-site://sites?cursor=", "/api/v1/sites"],
    [
      "quin-site://sites?cursor=a%2Fb&limit=20",
      "/api/v1/sites?cursor=a%2Fb&limit=20",
    ],
    [`quin-site://sites/${SITE}`, `/api/v1/sites/${SITE}`],
    [
      `quin-site://sites/${SITE}/deployments?cursor=x`,
      `/api/v1/sites/${SITE}/deployments?cursor=x`,
    ],
    [
      `quin-site://sites/${SITE}/deployments/${DEP}`,
      `/api/v1/sites/${SITE}/deployments/${DEP}`,
    ],
    [`quin-site://sites/${SITE}/cover`, `/api/v1/sites/${SITE}/cover`],
    [`quin-site://sites/${SITE}/analytics`, `/api/v1/sites/${SITE}/analytics`],
    [
      `quin-site://sites/${SITE}/analytics?range=30d`,
      `/api/v1/sites/${SITE}/analytics?range=30d`,
    ],
    [
      `quin-site://sites/analytics/pv24h?siteIds=${SITE},${DEP}`,
      `/api/v1/sites/analytics/pv24h?siteIds=${SITE}%2C${DEP}`,
    ],
    [
      `quin-site://sites/${SITE}/deployments/${DEP}/logs?offset=12`,
      `/api/v1/sites/${SITE}/deployments/${DEP}/logs?offset=12`,
    ],
  ])("maps %s", (uri, path) => {
    expect(resourcePath(uri)).toBe(path);
  });

  it.each([
    "quin-site://other",
    "https://sites/1",
    "quin-site://usage?cursor=1",
    "quin-site://plans?limit=1",
    "quin-site://plans/free",
    "quin-site://sites/abc",
    "quin-site://sites/0123",
    "quin-site://sites/1/deployments/2/logs/extra",
    "quin-site://sites/1/cover/2",
    "quin-site://sites/1/cover?offset=1",
    "quin-site://sites/1/settings",
    "quin-site://sites/1/deployments/2/logs?offset=-1",
    "quin-site://sites?limit=1e3",
    "quin-site://sites?cursor=a&cursor=b",
    "quin-site://sites/1/deployments/2?offset=1",
    "quin-site://user@sites",
    "quin-site://sites/..%2Fusage",
    "quin-site://sites/1/analytics?range=1y",
    "quin-site://sites/1/analytics?offset=1",
    "quin-site://sites/1/analytics/pages",
    "quin-site://sites/analytics",
    "quin-site://sites/analytics/pv24h?siteIds=1,abc",
    `quin-site://sites/analytics/pv24h?siteIds=${Array(21).fill("1").join(",")}`,
    "quin-site://sites/analytics/pv24h?range=24h",
    "not a uri",
  ])("rejects %s", (uri) => {
    expect(resourcePath(uri)).toBeUndefined();
  });
});
