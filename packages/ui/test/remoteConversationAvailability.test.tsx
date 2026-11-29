// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TID_V4_COMPOSER_SEND } from "@quin/shared";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ConversationComposer } from "@/v4/ConversationComposer.js";
import {
  RemoteConversationAvailability,
  useRemoteConversationAvailable,
} from "@/v4/RemoteConversationAvailability.js";
import {
  V4ConversationProvider,
  V4PaneConversationProvider,
} from "@/v4/V4ConversationContext.js";

/**
 * P1 远端断连发送门禁：
 * 1) 断连时 provider 保留已挂载的对话继续渲染，只把 availability 置 false；
 * 2) composer 的发送按钮随之禁用，且点击/提交路径不会真的发出命令；
 * 3) 重新连上后门禁自动恢复。
 *
 * 连接状态完全由 mock 的 workspace 解析结果驱动，不依赖任何真实网络或远端进程。
 */

const workspaceResolution = vi.hoisted(() => ({
  current: null as null | Record<string, unknown>,
}));

const composerSend = vi.hoisted(() => vi.fn(async () => {}));

const attachmentState = vi.hoisted(() => ({
  attachments: [] as Array<Record<string, unknown>>,
}));

/** 会话传输替身：主 provider 与 pane provider 共用同一份方法表。 */
const transportStub = vi.hoisted(() => {
  const noop = async () => ({});
  return {
    sendCommand: noop,
    fileChanges: noop,
    fileRewindPreview: noop,
    inputPrediction: noop,
    workflowRunEvents: noop,
    workflowRunArtifacts: noop,
    workflowRunArtifactData: noop,
    workflowRunArtifactRead: noop,
    workflowRunWorkspace: noop,
    workflowRunNodeResult: noop,
    workflowRuns: noop,
    attachmentPut: noop,
    attachmentRead: noop,
    attachmentReadRange: noop,
    onRuntimeRestart: () => () => {},
  };
});

vi.mock("@/hooks/useWorkspaceServices.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useWorkspaceServices.js")>();
  // 只替换连接解析：其余 services 解析保持真实实现，避免替身漏导出影响无关分支。
  return {
    ...actual,
    useWorkspaceServicesResolution: () => workspaceResolution.current,
  };
});

vi.mock("@/hooks/usePlatform.js", () => {
  // 任意平台方法都给一个 no-op，避免门禁用例被无关的平台依赖卡住。
  const platform = new Proxy(
    {},
    {
      get: (_target, key) => (key === "then" ? undefined : () => undefined),
    },
  );
  return {
    PlatformProvider: ({ children }: { children?: ReactNode }) => children,
    usePlatform: () => platform,
    useOptionalPlatform: () => platform,
    useSelectDirectory: () => async () => null,
    useConnectRemote: () => async () => {},
  };
});

vi.mock("@/v4/sessionDataLayer.js", () => ({
  SessionDataLayer: class {
    dispose(): void {}
  },
}));

vi.mock("@/v4/agentConversationTransport.js", () => ({
  createAgentConversationTransport: () => transportStub,
}));

// pane 路径的租约替身：只保留 provider 需要的身份与生命周期方法。
vi.mock("@/v4/workspaceConnectionRegistry.js", () => ({
  acquireWorkspaceConnection: () => ({
    layer: { dispose: () => {} },
    transport: transportStub,
    activateRemoteService: () => {},
    release: () => {},
  }),
}));

// 编辑器替身：真实 ChatPromptEditor 的发送键是表单内 type="submit"，
// 这里同样用 form.onSubmit 接住点击，才能验证「点击是否真的发出消息」。
vi.mock("@/prompt-editor/ChatPromptEditor.js", () => {
  let lastValue = "";
  return {
    ChatPromptEditor: (props: Record<string, unknown>) =>
      createElement(
        "form",
        {
          onSubmit: (event: { preventDefault: () => void }) => {
            event.preventDefault();
            (props.onSubmit as (value: string) => void)(lastValue);
          },
        },
        props.submitControl as ReactNode,
        createElement("textarea", {
          "data-testid": "composer-editor-input",
          placeholder: props.placeholder as string,
          disabled: props.disabled as boolean,
          onChange: (event: { target: { value: string } }) => {
            lastValue = event.target.value;
            (props.onChange as (value: string) => void)(event.target.value);
          },
        }),
      ),
  };
});

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children?: ReactNode }) => children,
}));

// 协同房间需要全局 StoreProvider；本组只验证门禁，不测协同。
vi.mock("@/collab/useCollabComposerRoom.js", () => ({
  useCollabComposerRoom: () => {},
}));

vi.mock("@/v4/composer/V4ComposerToolbar.js", () => ({
  V4ComposerModeSwitch: () => createElement("span"),
  V4ComposerModelControls: () => createElement("span", { "data-testid": "model-controls" }),
}));

vi.mock("@/v4/composer/V4ComposerCuaEntry.js", () => ({
  V4ComposerCuaEntry: () => createElement("span"),
}));

vi.mock("@/v4/composer/PromptPolishControl.js", () => ({
  PromptPolishControl: () => createElement("span", { "data-testid": "prompt-polish" }),
}));

vi.mock("@/v4/composer/VoiceInputButton.js", () => ({
  VoiceInputButton: () => createElement("span", { "data-testid": "voice-input" }),
}));

vi.mock("@/v4/composer/useComposerAttachments.js", () => ({
  useComposerAttachments: () => ({
    attachmentError: null,
    adoptSentAttachments: vi.fn(async () => {}),
    attachmentInputRef: { current: null },
    attachments: attachmentState.attachments,
    clearAttachments: vi.fn(),
    handleAttachmentInputChange: vi.fn(),
    handleDragLeaveComposer: vi.fn(),
    handleDragOverComposer: vi.fn(),
    handleDropComposer: vi.fn(),
    handlePaste: vi.fn(),
    handleWhiteboardMentionSelected: vi.fn(),
    hasAttachments: false,
    hasUnreadyAttachments: false,
    isDraggingOverComposer: false,
    openAttachmentPicker: vi.fn(),
    // 空数组表示「没有待上传附件」，submit 才会走真实发送路径。
    prepareForSend: vi.fn(async () => []),
    removeAttachment: vi.fn(),
    retryAttachment: vi.fn(),
    setAttachmentError: vi.fn(),
  }),
}));

const fakeServices = { quinAgentService: { ready: true } } as unknown as Record<string, unknown>;

function readyResolution() {
  return {
    services: fakeServices,
    remoteSessionId: "remote-1",
    isRemoteTarget: true,
    connectionKind: "remote-ready",
    rpcReady: true,
  };
}

function disconnectedResolution() {
  return {
    // 断连时 resolver 给的是断连代理；availability 只看 rpcReady。
    services: { quinAgentService: { ready: false } } as unknown as Record<string, unknown>,
    remoteSessionId: null,
    isRemoteTarget: true,
    connectionKind: "remote-waiting",
    rpcReady: false,
  };
}

function AvailabilityProbe() {
  const available = useRemoteConversationAvailable();
  return createElement("span", { "data-testid": "availability" }, String(available));
}

const AnyConversationComposer = ConversationComposer as unknown as ComponentType<
  Record<string, unknown>
>;

/** 最小可渲染的 composer 入参：草稿态 + 无历史快照，发送门禁只由 availability 决定。 */
function composerProps(): Record<string, unknown> {
  return {
    composerDraft: { text: "", updatedAt: 0 },
    draftMode: true,
    onSelectModel: vi.fn(),
    onSelectThought: vi.fn(),
    onSendText: composerSend,
    onStop: vi.fn(),
    onSwitchMode: vi.fn(),
    replaceComposerDraft: vi.fn(),
    sessionId: null,
    snapshot: null,
    updateComposerContent: vi.fn(),
    workspacePath: "/workspace",
  };
}

function composerTree(available: boolean) {
  return createElement(
    QuinIntlProvider,
    { initialLocale: "zh-CN" },
    createElement(
      RemoteConversationAvailability,
      { available },
      createElement(AnyConversationComposer, composerProps()),
    ),
  );
}

/** 输入一段草稿：发送按钮的可用性只有在有内容时才具备意义。 */
function typeDraft(): void {
  fireEvent.change(screen.getByTestId("composer-editor-input"), {
    target: { value: "远端断连门禁" },
  });
}

describe("远端会话可用性门禁", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    attachmentState.attachments = [];
    workspaceResolution.current = readyResolution();
  });

  afterEach(() => {
    // 未开启 vitest globals，RTL 不会自动清理；不清会把上一例的发送按钮带进下一例。
    cleanup();
    workspaceResolution.current = null;
  });

  it("断连时保留已挂载的对话，并把 availability 切成不可用；重连后恢复", () => {
    const renderProvider = () =>
      createElement(
        V4ConversationProvider,
        {
          workspacePath: "/workspace",
          workspaceIdentity: "ssh://host/workspace",
          sessionId: "session-1",
          disconnectedBanner: createElement("span", null, "设备未连接"),
        },
        createElement(AvailabilityProbe),
      );

    const { rerender } = render(renderProvider());
    expect(screen.getByTestId("availability").textContent).toBe("true");

    // 远端设备断开：session 从 store 注销，resolver 变成 remote-waiting。
    workspaceResolution.current = disconnectedResolution();
    rerender(renderProvider());
    // 关键点：对话没有被卸载（不是 blank），只是不可写。
    expect(screen.getByTestId("availability").textContent).toBe("false");
    expect(screen.getByText("设备未连接")).toBeTruthy();

    // 重连成功后自动恢复可用。
    workspaceResolution.current = readyResolution();
    rerender(renderProvider());
    expect(screen.getByTestId("availability").textContent).toBe("true");
    expect(screen.queryByText("设备未连接")).toBeNull();
  });

  it("分屏 pane（桌面与手机主聊天区）断连时同样保留内容并关闸", () => {
    const renderPane = () =>
      createElement(
        V4PaneConversationProvider,
        {
          scope: { workspacePath: "/workspace", workspaceIdentity: "ssh://host/workspace" },
          sessionId: "session-1",
        },
        createElement(AvailabilityProbe),
      );

    const { rerender } = render(renderPane());
    expect(screen.getByTestId("availability").textContent).toBe("true");

    workspaceResolution.current = disconnectedResolution();
    rerender(renderPane());
    expect(screen.getByTestId("availability").textContent).toBe("false");

    workspaceResolution.current = readyResolution();
    rerender(renderPane());
    expect(screen.getByTestId("availability").textContent).toBe("true");
  });

  it("首次挂载就断连时渲染占位，而不是把整块对话区留成空白", () => {
    // 冷启动（刷新页面 / 重新进入会话）时没有可保留的 ready 服务。
    workspaceResolution.current = disconnectedResolution();
    render(
      createElement(
        V4PaneConversationProvider,
        {
          scope: { workspacePath: "/workspace", workspaceIdentity: "ssh://host/workspace" },
          sessionId: "session-1",
          unavailableFallback: createElement("span", { "data-testid": "fallback" }, "设备未连接"),
        },
        createElement(AvailabilityProbe),
      ),
    );

    expect(screen.getByTestId("fallback").textContent).toBe("设备未连接");
    expect(screen.queryByTestId("availability")).toBeNull();
  });

  it("断连时发送按钮禁用、显示未连接提示，且点击不会发出消息", () => {
    render(composerTree(false));
    typeDraft();

    const sendButton = screen.getByTestId(TID_V4_COMPOSER_SEND);
    expect((sendButton as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("remote-send-unavailable").textContent).toBe(
      "设备未连接，暂时无法发送",
    );
    // 断连时模型控件让位给提示，避免继续展示「这台设备连得上」。
    expect(screen.queryByTestId("model-controls")).toBeNull();
    // 编辑器占位也换成不可用原因。
    expect(
      (screen.getByTestId("composer-editor-input") as HTMLTextAreaElement).placeholder,
    ).toBe("设备未连接，暂时无法发送");

    fireEvent.click(sendButton);
    // 即使点击事件穿透到 onClick，提交闭包里的二次门禁也必须拦下。
    expect(composerSend).not.toHaveBeenCalled();
  });

  it("重新连上后发送按钮恢复可用并能真正发出消息", async () => {
    const { rerender } = render(composerTree(false));
    typeDraft();
    expect((screen.getByTestId(TID_V4_COMPOSER_SEND) as HTMLButtonElement).disabled).toBe(true);

    // 同一实例上把连接态切回可用：草稿保留，门禁自动放开。
    rerender(composerTree(true));

    const sendButton = screen.getByTestId(TID_V4_COMPOSER_SEND) as HTMLButtonElement;
    expect(sendButton.disabled).toBe(false);
    expect(screen.queryByTestId("remote-send-unavailable")).toBeNull();
    expect((screen.getByTestId("composer-editor-input") as HTMLTextAreaElement).value).toBe(
      "远端断连门禁",
    );

    fireEvent.click(sendButton);
    // 恢复后走真实提交路径：门禁放开，消息交回宿主。
    await waitFor(() => expect(composerSend).toHaveBeenCalledTimes(1));
  });
});
