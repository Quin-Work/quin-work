/**
 * 资源订阅登记表：pending（已申请、等回执）与 committed（回执已到）必须分开计数。
 * 修复前把申请当订阅，第二个会话在第一个会话的回执到达前就误判"已订阅"而提前返回，
 * 后续退订又会删掉别人的登记。
 */
import { describe, expect, it } from "vitest";
import { McpResourceSubscriptionRegistry } from "../src/mcp/resource-subscriptions.js";

describe("McpResourceSubscriptionRegistry", () => {
  it("回执前只算 pending，commit 之后才算已订阅", () => {
    const registry = new McpResourceSubscriptionRegistry();
    const registration = registry.begin("srv", "file:///a", "session-1");

    expect(registry.hasCommitted("srv", "file:///a")).toBe(false);
    expect(registry.subscribers("srv", "file:///a")).toEqual(["session-1"]);

    registration.commit();
    expect(registry.hasCommitted("srv", "file:///a")).toBe(true);
  });

  it("两个在途申请：一个失败不撤掉另一个，成功的那个提交后仍算已订阅", () => {
    const registry = new McpResourceSubscriptionRegistry();
    const first = registry.begin("srv", "file:///a", "session-1");
    const second = registry.begin("srv", "file:///a", "session-2");

    // 只有最后一个在途/已提交登记归零时才需要远端退订。
    expect(first.release()).toBe(false);
    second.commit();

    expect(registry.hasCommitted("srv", "file:///a")).toBe(true);
    // 失败的那个申请已从表里摘掉，只有真正持有订阅的会话继续被通知。
    expect(registry.subscribers("srv", "file:///a")).toEqual(["session-2"]);
  });

  it("唯一申请失败时归零并需要远端退订", () => {
    const registry = new McpResourceSubscriptionRegistry();
    expect(registry.begin("srv", "file:///a", "session-1").release()).toBe(true);
    // server 键本身保留（counts 只报 uri 层），关键是 uri 已归零。
    expect(registry.counts()).toEqual({ srv: {} });
  });

  it("登记被前缀清理后，迟到的 commit 不能复活它", () => {
    const registry = new McpResourceSubscriptionRegistry();
    const registration = registry.begin("srv", "file:///a", "session-1:resource");
    expect(registry.removeByPrefix("session-1:")).toEqual([{ serverName: "srv", uri: "file:///a" }]);

    registration.commit();
    expect(registry.counts()).toEqual({ srv: {} });
    expect(registry.hasCommitted("srv", "file:///a")).toBe(false);
  });

  it("同一 key 可以重复申请，结算一次不影响未结算的那次", () => {
    const registry = new McpResourceSubscriptionRegistry();
    const first = registry.begin("srv", "file:///a", "session-1");
    const second = registry.begin("srv", "file:///a", "session-1");

    first.commit();
    // 已提交的登记不会因为另一位在途申请被 release 而消失。
    expect(second.release()).toBe(false);
    expect(registry.hasCommitted("srv", "file:///a")).toBe(true);
  });
});
