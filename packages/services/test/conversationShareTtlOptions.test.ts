import { describe, expect, it } from "vitest";
import { conversationShareTtlOptions } from "../src/conversation-share/conversationShareService.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe("conversationShareTtlOptions（Q7 有效期候选）", () => {
  it("取常用档位与服务端区间的交集", () => {
    expect(conversationShareTtlOptions({ ttl_ms: 7 * DAY, min_ttl_ms: DAY, max_ttl_ms: 30 * DAY }))
      .toEqual([DAY, 7 * DAY, 30 * DAY]);
    expect(conversationShareTtlOptions({ ttl_ms: 7 * DAY, min_ttl_ms: HOUR, max_ttl_ms: 7 * DAY }))
      .toEqual([HOUR, DAY, 7 * DAY]);
  });

  it("区间过窄导致交集为空时退化为服务端默认单一档", () => {
    expect(
      conversationShareTtlOptions({ ttl_ms: 2 * HOUR, min_ttl_ms: 2 * HOUR, max_ttl_ms: 2 * HOUR }),
    ).toEqual([2 * HOUR]);
  });

  it("老服务端没有 min/max 时按默认 ttl 收敛成单档", () => {
    expect(conversationShareTtlOptions({ ttl_ms: 5 * DAY })).toEqual([5 * DAY]);
  });
});
