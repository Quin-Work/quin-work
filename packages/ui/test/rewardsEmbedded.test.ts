import { describe, expect, it } from "vitest";
import {
  buildRewardsUrl,
  isTrustedRewardsUrl,
  resolveRewardsOrigin,
  REWARDS_PARTITION,
  REWARDS_CONTEXT_EVENT,
} from "@luan/shared";

describe("Rewards embedded contract", () => {
  it("直接使用新分区和事件，旧主页不再受信任", () => {
    expect(REWARDS_PARTITION).toBe("persist:luan-rewards");
    expect(REWARDS_CONTEXT_EVENT).toBe("luan-rewards-context");
    for (const lang of ["cn", "en"]) {
      expect(isTrustedRewardsUrl(`https://www.luanwork.com/${lang}/referrals?embedded=app`)).toBe(false);
      expect(
        isTrustedRewardsUrl(`http://localhost:3000/${lang}/referrals?embedded=app`, { dev: true }),
      ).toBe(false);
    }
  });
  it("解析三环境及 cn/en 和主题", () => {
    expect(resolveRewardsOrigin({ env: "test", dev: true })).toBe("https://www.luanwork.com");
    expect(resolveRewardsOrigin({ env: "production", dev: true })).toBe("https://www.luanwork.com");
    expect(resolveRewardsOrigin({ env: "test" })).toBe("https://www.luanwork.com");
    expect(resolveRewardsOrigin({ env: "production" })).toBe("https://www.luanwork.com");
    expect(buildRewardsUrl("https://www.luanwork.com", "zh-CN", "zai-light")).toBe(
      "https://www.luanwork.com/cn/rewards?embedded=app&theme=zai-light",
    );
    expect(buildRewardsUrl("https://www.luanwork.com", "en-US", "zai-dark")).toContain(
      "/en/rewards?",
    );
  });
  it("本地网页必须显式覆盖且仅开发模式允许", () => {
    for (const env of ["test", "production"] as const) {
      expect(resolveRewardsOrigin({ env, dev: true, override: "http://localhost:3000" })).toBe(
        "http://localhost:3000",
      );
      expect(resolveRewardsOrigin({ env, override: "http://localhost:3000" })).toBe(
        env === "test" ? "https://www.luanwork.com" : "https://www.luanwork.com",
      );
    }
  });
  it("只允许可信 origin 和精确 rewards 路径", () => {
    expect(resolveRewardsOrigin({ env: "production", override: "not-a-url" })).toBe(
      "https://www.luanwork.com",
    );
    expect(isTrustedRewardsUrl("https://www.luanwork.com/en/rewards?embedded=app")).toBe(true);
    for (const url of [
      "https://www.luanwork.com.evil.test/en/rewards?embedded=app",
      "https://user@luan.z.ai/en/rewards?embedded=app",
      "https://www.luanwork.com/en/rewards-fake?embedded=app",
      "https://www.luanwork.com/en/rewards",
      "http://localhost:3000/en/rewards?embedded=app",
    ]) {
      expect(isTrustedRewardsUrl(url)).toBe(false);
    }
    expect(
      isTrustedRewardsUrl("http://localhost:3000/cn/rewards?embedded=app", { dev: true }),
    ).toBe(true);
  });
});
