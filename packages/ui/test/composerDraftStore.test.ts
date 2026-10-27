import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getV4ComposerDraftStorageKey,
  persistV4ComposerDraft,
  readV4ComposerDraft,
  V4_DRAFT_SCOPE_ROOT,
} from "@/v4/composer/composerDraftStore.js";

const selection = {
  providerId: "personal-provider",
  modelId: "model-a",
  options: { reasoningLevel: "high" },
};
const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => values.set(key, value),
  removeItem: (key: string) => values.delete(key),
};
const workspace = "/workspace";
const read = (scope = "session-a") => readV4ComposerDraft(workspace, undefined, scope);

describe("Composer Draft 只持久化文字草稿", () => {
  beforeEach(() => {
    values.clear();
    vi.stubGlobal("window", { localStorage: storage });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(["", " \n\t"])("TD01 空正文 %j 不因配置或元数据写盘", (text) => {
    const write = vi.spyOn(storage, "setItem");
    persistV4ComposerDraft(workspace, undefined, V4_DRAFT_SCOPE_ROOT, {
      text,
      mode: "yolo",
      modelSelection: selection,
      editorStateJson: "{}",
    });
    expect(read(V4_DRAFT_SCOPE_ROOT)).toBeNull();
    expect(write).not.toHaveBeenCalled();
  });

  it("TD04 删空后移除记录，保留其他 Session 的文字草稿", () => {
    persistV4ComposerDraft(workspace, undefined, "other", { text: "keep", mode: "build" });
    persistV4ComposerDraft(workspace, undefined, "session-a", { text: "draft", mode: "yolo" });
    persistV4ComposerDraft(workspace, undefined, "session-a", { text: " ", mode: "yolo" });
    expect(read()).toBeNull();
    expect(read("other")?.text).toBe("keep");
  });

  it("CS08 读取不写盘，显式写入清理旧空白记录并保留有文字草稿", () => {
    const key = getV4ComposerDraftStorageKey(workspace);
    storage.setItem(
      key,
      JSON.stringify({
        version: 1,
        scopes: {
          __draft__: { text: "", mode: "yolo", modelSelection: selection, updatedAt: 1 },
          other: { text: "keep", mode: "build", updatedAt: 2 },
        },
      }),
    );
    const write = vi.spyOn(storage, "setItem");
    const remove = vi.spyOn(storage, "removeItem");
    expect(read(V4_DRAFT_SCOPE_ROOT)).toBeNull();
    expect(write).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    persistV4ComposerDraft(workspace, undefined, V4_DRAFT_SCOPE_ROOT, { text: "" });
    expect(JSON.parse(storage.getItem(key)!).scopes.__draft__).toBeUndefined();
    expect(read("other")?.text).toBe("keep");
  });

  it("文字草稿保留已初始化的空选择", () => {
    persistV4ComposerDraft(workspace, undefined, "session-a", { text: "draft", mode: "build" });
    expect(read()).toMatchObject({ text: "draft", mode: "build" });
    expect(read()?.modelSelection).toBeUndefined();
  });

  it("发送后清空正文也删除持久配置", () => {
    const draft = { text: "prompt", mode: "plan" as const, modelSelection: selection };
    persistV4ComposerDraft(workspace, undefined, "session-a", draft);
    expect(read()).toMatchObject({ text: "prompt", mode: "build", planEnabled: true });
    persistV4ComposerDraft(workspace, undefined, "session-a", { ...draft, text: "" });
    expect(read()).toBeNull();
  });

  it("同路径不同远端与 Root/Session scope 互相隔离", () => {
    persistV4ComposerDraft(workspace, "remote-a", V4_DRAFT_SCOPE_ROOT, {
      text: "draft",
      mode: "edit",
    });
    persistV4ComposerDraft(workspace, "remote-b", V4_DRAFT_SCOPE_ROOT, {
      text: "draft",
      mode: "plan",
    });
    persistV4ComposerDraft(workspace, "remote-a", "session-a", { text: "draft", mode: "yolo" });
    expect(readV4ComposerDraft("/other-path", "remote-a", V4_DRAFT_SCOPE_ROOT)?.mode).toBe("edit");
    expect(readV4ComposerDraft(workspace, "remote-b", V4_DRAFT_SCOPE_ROOT)).toMatchObject({
      mode: "build",
      planEnabled: true,
    });
    expect(readV4ComposerDraft(workspace, "remote-a", "session-a")?.mode).toBe("yolo");
    expect(read()).toBeNull();
  });

  it("冷启动初始化 Root scope 时保留已有 Session scope", () => {
    persistV4ComposerDraft(workspace, undefined, "session-a", {
      text: "draft",
      mode: "edit",
      modelSelection: {
        providerId: "e2e-deepseek",
        modelId: "deepseek-v4-flash",
        options: { reasoningLevel: "max" },
      },
    });
    persistV4ComposerDraft(workspace, undefined, V4_DRAFT_SCOPE_ROOT, {
      text: "draft",
      mode: "build",
      modelSelection: {
        providerId: "e2e-deepseek",
        modelId: "deepseek-v4-flash",
        options: { reasoningLevel: "max" },
      },
    });
    expect(read("session-a")).toMatchObject({ mode: "edit" });
    expect(read(V4_DRAFT_SCOPE_ROOT)).toMatchObject({ mode: "build" });
  });

  it("兼容旧文本草稿，按叶子隔离损坏的当前选择", () => {
    storage.setItem(
      getV4ComposerDraftStorageKey(workspace),
      JSON.stringify({
        version: 1,
        scopes: {
          old: { text: "old text", editorStateJson: "{}", updatedAt: 1 },
          "session-a": {
            text: "keep",
            mode: "edit",
            modelSelection: { ...selection, options: 7 },
            updatedAt: 2,
          },
          invalid: { text: 42, mode: "edit", updatedAt: 3 },
          legacyEmpty: { text: "", mode: "yolo", modelSelection: selection, updatedAt: 4 },
        },
      }),
    );
    expect(read("old")).toEqual({ text: "old text", editorStateJson: "{}", updatedAt: 1 });
    expect(read()?.modelSelection).toEqual({
      providerId: selection.providerId,
      modelId: selection.modelId,
    });
    expect(read()?.mode).toBe("edit");
    expect(read("invalid")).toBeNull();
    // 旧版本空草稿只过滤，不再阻挡默认值。
    expect(read("legacyEmpty")).toBeNull();
  });

  it("旧事件消费字段与初始化标记不再参与文字恢复", () => {
    storage.setItem(
      getV4ComposerDraftStorageKey(workspace),
      JSON.stringify({
        version: 1,
        scopes: {
          "session-a": {
            text: "keep",
            mode: "build",
            initializeFromNewTask: true,
            lastPermissionGrantId: "old",
            lastPlanTransitionId: "old",
            updatedAt: 1,
          },
        },
      }),
    );
    expect(read()).toEqual({ text: "keep", mode: "build", planEnabled: false, updatedAt: 1 });
  });

  it("长期使用的模型选择不会因 scope 数量被静默淘汰", () => {
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => ++now);
    for (let index = 0; index < 501; index++) {
      persistV4ComposerDraft(workspace, undefined, `scope-${index}`, {
        text: "draft",
        mode: "build",
      });
      if (index === 50 || index === 499) expect(read("scope-0")).not.toBeNull();
    }
    expect(read("scope-0")).not.toBeNull();
    expect(read("scope-1")?.mode).toBe("build");
    expect(read("scope-500")?.mode).toBe("build");
  });

  it("存储不可读不能让 Composer 崩溃", () => {
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    expect(() => read()).not.toThrow();
    expect(read()).toBeNull();
  });
});
