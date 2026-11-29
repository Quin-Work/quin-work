import { describe, expect, it, vi } from "vitest";
import {
  installEmbeddedBrowserDesignBridge,
  readEmbeddedBrowserDesignMessage,
  readEmbeddedBrowserDesignUndoKey,
} from "../src/preload/embeddedBrowserDesignBridge.js";
import { EMBEDDED_BROWSER_DESIGN_BRIDGE, EmbeddedBrowserWebviewChannels } from "@quin/shared";

const targetWindow = { name: "guest" } as unknown as Window;

function messageEvent(data: unknown, source: unknown = targetWindow): MessageEvent {
  return { data, source } as unknown as MessageEvent;
}

function keyEvent(overrides: Record<string, unknown> = {}): KeyboardEvent {
  return {
    isTrusted: true,
    repeat: false,
    altKey: false,
    metaKey: false,
    ctrlKey: true,
    shiftKey: false,
    key: "z",
    // 空路径即可覆盖「焦点不在输入框」的分支；editable 判定依赖真实 DOM，见下一条注释。
    composedPath: () => [],
    ...overrides,
  } as unknown as KeyboardEvent;
}

describe("embeddedBrowserDesignBridge", () => {
  it("只接受来自本窗口、带命名空间且非空的事件信封", () => {
    const events = [{ kind: "click" }];

    expect(
      readEmbeddedBrowserDesignMessage(
        messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events }),
        targetWindow,
      ),
    ).toEqual(events);

    // 别的窗口发来的
    expect(
      readEmbeddedBrowserDesignMessage(
        messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events }, {}),
        targetWindow,
      ),
    ).toBeNull();
    // 没有命名空间
    expect(
      readEmbeddedBrowserDesignMessage(messageEvent({ events }), targetWindow),
    ).toBeNull();
    // events 不是数组 / 是空数组
    expect(
      readEmbeddedBrowserDesignMessage(
        messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events: "x" }),
        targetWindow,
      ),
    ).toBeNull();
    expect(
      readEmbeddedBrowserDesignMessage(
        messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events: [] }),
        targetWindow,
      ),
    ).toBeNull();
    // 非对象
    expect(readEmbeddedBrowserDesignMessage(messageEvent("x"), targetWindow)).toBeNull();
  });

  it("超过上限的消息按 UTF-8 字节丢弃", () => {
    const big = "中".repeat(Math.ceil(EMBEDDED_BROWSER_DESIGN_BRIDGE.maxMessageBytes / 3) + 1);

    expect(
      readEmbeddedBrowserDesignMessage(
        messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events: [big] }),
        targetWindow,
      ),
    ).toBeNull();
  });

  it("只认真实按键派发的 Cmd/Ctrl+Z，Shift 表示重做", () => {
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent())).toEqual({ redo: false });
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ shiftKey: true }))).toEqual({ redo: true });
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ metaKey: true, ctrlKey: false }))).toEqual({
      redo: false,
    });
  });

  it("忽略不可信、重复、带 Alt 或不是 Z 的按键", () => {
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ isTrusted: false }))).toBeNull();
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ repeat: true }))).toBeNull();
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ altKey: true }))).toBeNull();
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ key: "y" }))).toBeNull();
    expect(readEmbeddedBrowserDesignUndoKey(keyEvent({ ctrlKey: false }))).toBeNull();
  });

  it("安装后转发合法消息与撤销快捷键，卸载后不再转发", () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const fakeWindow = {
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        const set = listeners.get(type) ?? new Set();
        set.add(listener);
        listeners.set(type, set);
      },
      removeEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners.get(type)?.delete(listener);
      },
    } as unknown as Window;
    const sendToHost = vi.fn();

    const dispose = installEmbeddedBrowserDesignBridge(fakeWindow, sendToHost);
    const emit = (type: string, event: unknown) => {
      for (const listener of listeners.get(type) ?? []) listener(event);
    };

    emit(
      "message",
      messageEvent({
        [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1,
        events: [{ kind: "click" }],
      }, fakeWindow),
    );
    emit("keydown", keyEvent());
    expect(sendToHost).toHaveBeenCalledWith(EmbeddedBrowserWebviewChannels.DesignEvents, [
      { kind: "click" },
    ]);
    expect(sendToHost).toHaveBeenCalledWith(EmbeddedBrowserWebviewChannels.DesignUndoShortcut, {
      redo: false,
    });

    dispose();
    sendToHost.mockClear();
    emit(
      "message",
      messageEvent({ [EMBEDDED_BROWSER_DESIGN_BRIDGE.messageKey]: 1, events: [{}] }, fakeWindow),
    );
    emit("keydown", keyEvent());
    expect(sendToHost).not.toHaveBeenCalled();
  });
});
