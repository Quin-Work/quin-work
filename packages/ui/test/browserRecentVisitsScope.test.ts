/**
 * 最近访问的作用域键与可追踪 URL 判定是两条纯规则，最近访问列表、清空、跨会话隔离都依赖它们：
 * scope 键决定「谁和谁共用一份历史」，URL 判定决定「什么该被记住」。
 */

import { describe, expect, it } from "vitest";
import {
  getBrowserVisitScopeKey,
  isTrackableBrowserVisitUrl,
} from "@/store/browserRecentVisitsStore.js";

describe("getBrowserVisitScopeKey", () => {
  it("按 workspace + 远端会话 + 会话三元组区分作用域", () => {
    expect(
      getBrowserVisitScopeKey({ workspaceKey: "/ws", sessionId: "task-1" }),
    ).toBe(JSON.stringify(["/ws", "", "task-1"]));
    expect(
      getBrowserVisitScopeKey({
        workspaceKey: "/ws",
        remoteSessionId: "remote-1",
        sessionId: "task-1",
      }),
    ).toBe(JSON.stringify(["/ws", "remote-1", "task-1"]));
  });

  it("同一个会话在不同 workspace 下不共用历史", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: "/ws-a", sessionId: "task-1" })).not.toBe(
      getBrowserVisitScopeKey({ workspaceKey: "/ws-b", sessionId: "task-1" }),
    );
  });

  it("缺 workspace 或会话时返回 null（不并入共享桶）", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: "", sessionId: "task-1" })).toBeNull();
    expect(getBrowserVisitScopeKey({ workspaceKey: "/ws", sessionId: "   " })).toBeNull();
  });

  it("unscoped 是浏览器 IPC 的草稿编码，不算作用域", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: "/ws", sessionId: "unscoped" })).toBeNull();
  });

  it("两端空白被归一，不产生重复作用域", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: " /ws ", sessionId: " task-1 " })).toBe(
      getBrowserVisitScopeKey({ workspaceKey: "/ws", sessionId: "task-1" }),
    );
  });
});

describe("isTrackableBrowserVisitUrl", () => {
  it("只认 http / https / file", () => {
    expect(isTrackableBrowserVisitUrl("https://example.test/docs")).toBe(true);
    expect(isTrackableBrowserVisitUrl("http://example.test/")).toBe(true);
    expect(isTrackableBrowserVisitUrl("file:///C:/tmp/page.html")).toBe(true);
  });

  it("about: / data: / 非法 URL 不记录", () => {
    expect(isTrackableBrowserVisitUrl("about:blank")).toBe(false);
    expect(isTrackableBrowserVisitUrl("data:text/html,<p>x</p>")).toBe(false);
    expect(isTrackableBrowserVisitUrl("not a url")).toBe(false);
    expect(isTrackableBrowserVisitUrl("")).toBe(false);
  });
});
