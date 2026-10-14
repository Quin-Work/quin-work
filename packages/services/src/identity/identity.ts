import type { Event } from "@quin/rpc";
import { ServiceChannels } from "@quin/shared";
import type {
  AddressStyle,
  BehaviorDropReason,
  DroppedBehaviorEntry,
  EffectiveBehavior,
  IdentityScanHit,
  IdentitySnapshot,
  IdentityWarning,
} from "@quin/identity";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 称呼与身份的服务面（PRD-Quin-Work.md FR-19）。
 *
 * 这一层只做两件事：**把 `@quin/identity` 的文件真相搬到 Host 侧**，
 * 以及**让桌面端 / Web / Bot 走同一条读写路径**。业务规则（默认值、白名单、硬底线、
 * 优先级）都在 `@quin/identity` 里，这里不复制一份——两份规则最后一定会漂移。
 *
 * 三个方法各自对应一个文件，是刻意的：设置页的保存按钮不会"顺手"改到用户没在编辑的文件。
 */

/** 用户在设置页显式配置的值（FR-19.25：显式值优先于文件）。 */
export interface IdentityOverlayInput {
  assistantName?: string;
  userAddress?: string;
  tone?: "concise" | "formal" | "neutral" | "playful" | "warm";
  autonomy?: "act-first" | "ask-first" | "balanced";
}

export interface IdentityView {
  /** 身份目录的绝对路径（设置页"打开目录"用）。 */
  directory: string;
  /** 三个文件的**原始内容**（未解析）；缺失为 null。 */
  files: {
    identity: string | null;
    soul: string | null;
    user: string | null;
  };
  /** 解析后的四要素与行为策略（FR-19.1 ~ 19.5 / 19.20）。 */
  snapshot: IdentitySnapshot;
}

export interface IdentityWriteResult {
  /** 写完之后立刻回读的视图：调用方不必再发一次读请求，也不会读到两个人改的中间态。 */
  view: IdentityView;
}

export interface IdentityFilePatch {
  assistantName?: string | null;
  introduction?: string | null;
}

export interface IdentitySoulPatch {
  name?: string | null;
  prompt?: string | null;
  keepCodingInstructions?: boolean | null;
  behavior?: Record<string, unknown> | null;
}

export interface IdentityUserPatch {
  address?: string | null;
  relationship?: string | null;
  addressStyle?: string | null;
  allowAssistantToAddressUser?: boolean | null;
  profile?: string | null;
}

export interface IdentityImportResult {
  imported: string[];
  skipped: string[];
}

export interface IdentityExportResult {
  directory: string;
  exported: string[];
}

export interface IIdentityService {
  /** 读：三个文件 + 解析结果。**不建文件**。 */
  readIdentity(params?: {
    overlay?: IdentityOverlayInput;
    availableTools?: string[];
  }): Promise<IdentityView>;
  /** 按模板补齐缺失的三个文件（不覆盖已有内容），返回新建了哪些。 */
  ensureIdentityFiles(): Promise<{ created: string[]; view: IdentityView }>;
  writeIdentity(patch: IdentityFilePatch): Promise<IdentityWriteResult>;
  writeSoul(patch: IdentitySoulPatch): Promise<IdentityWriteResult>;
  writeUser(patch: IdentityUserPatch): Promise<IdentityWriteResult>;
  /** 从某个目录导入（FR-19.9）；默认覆盖，mode 为 fill-missing 时只补缺失。 */
  importIdentity(params: {
    sourceDirectory: string;
    mode?: "replace" | "fill-missing";
  }): Promise<IdentityImportResult>;
  exportIdentity(params: { targetDirectory: string }): Promise<IdentityExportResult>;
  /**
   * 外部改文件（FR-19.7）。
   *
   * **是事件而不是"接收回调参数的方法"**：RPC 边界传不了函数——
   * 把回调当参数发出去会让序列化产出 0 字节负载，对端 `JSON.parse("")` 直接崩掉 host 进程（实测）。
   * 事件走的是 RPC 自带的事件通道（`listen`），订阅与退订都由它管。
   */
  readonly onIdentityChange: Event<void>;
}

export const IIdentityService = createServiceDescriptor<IIdentityService>(ServiceChannels.Identity);

/**
 * 行为策略被丢弃 / 钳制的项要能出现在 UI 上（FR-19.24：人设改变行为必须用户知情）。
 * 这些类型从 `@quin/identity` 转出来，避免 UI 直接依赖那个包。
 */
export type {
  AddressStyle,
  BehaviorDropReason,
  DroppedBehaviorEntry,
  EffectiveBehavior,
  IdentityScanHit,
  IdentitySnapshot,
  IdentityWarning,
};
