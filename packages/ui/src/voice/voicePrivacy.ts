// 语音隐私指示（PRD-Luan-Work.md FR-14.11 / FR-14.30）。
//
// 回答用户在按下麦克风前真正关心的安全问题：**这段录音会去哪里**。
// 结论只能从用户自己的配置推导（钉死的转写服务商，或能力路由的候选），
// 不做任何"听起来更安心"的承诺——只有确认是不回环/内网地址才敢说"不经过公网"。
//
// 这里的解析是**界面侧的预测**，不是路由事实：真正选哪个服务商由 CLI 的转写端口决定。
// 所以候选多于一个时只列候选名，绝不猜"会是哪一个"；配置还没加载（或没有任何
// 声明了「语音转写」能力的服务商）时返回 null，界面就不显示去向，而不是含糊其辞。

import type { VoiceSettings } from "@luan/shared";

/** 端点可达范围：`machine` = 本机回环；`lan` = 内网 / 单标签主机名；`public` = 公网。 */
export type VoicePrivacyScope = "machine" | "lan" | "public";

export interface VoiceEndpointView {
  /** 展示用 host（含端口）；来自 baseUrl 的 authority 部分。 */
  host: string;
  scope: VoicePrivacyScope;
}

export interface VoiceTranscriptionCandidate {
  providerId: string;
  label: string;
  baseUrl?: string | null;
}

export type VoiceTranscriptionDestination =
  /** 端点已确定：明说 host 与可达范围。 */
  | { kind: "endpoint"; host: string; scope: VoicePrivacyScope }
  /** 端点不确定（多候选路由，或目标服务商没有可解析的 baseUrl）：只列服务商名。 */
  | { kind: "providers"; labels: readonly string[] };

/**
 * 从 baseUrl 取展示用的 host 与可达范围。
 *
 * 解析不了（空、非 URL、没有 authority）就返回 null——宁可少说一句，不猜。
 * IPv6 的 `url.hostname` 不带方括号（`::1`），展示用的 `url.host` 带端口也不带方括号以外的修饰。
 */
export function voiceEndpointView(baseUrl: string | null | undefined): VoiceEndpointView | null {
  if (!baseUrl) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return null;
  }
  if (url.host.length === 0) {
    return null;
  }
  return { host: url.host, scope: classifyVoiceEndpointHost(url.hostname) };
}

/**
 * 主机名 → 可达范围。
 *
 * `machine`：回环地址（localhost / *.localhost / 127.0.0.0/8 / ::1）——流量不出本机。
 * `lan`：私有网段（10/8、192.168/16、172.16/12、169.254/16）、`.local`（mDNS）以及
 * 不含点的单标签主机名（只可能是 hosts 条目或内网解析，不可能是公网 FQDN）。
 * 其余一律按 `public` 处理——包括认不出的 IPv6 等：把"上传到公网"说重一点没关系，
 * 把公网上传说成"不出内网"才是事故。
 */
export function classifyVoiceEndpointHost(hostname: string): VoicePrivacyScope {
  const host = hostname.trim().toLowerCase().replace(/^\[/u, "").replace(/\]$/u, "");
  if (host.length === 0) {
    return "public";
  }
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host.startsWith("127.")
  ) {
    return "machine";
  }
  if (!host.includes(".")) {
    return "lan";
  }
  if (
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    host.endsWith(".local")
  ) {
    return "lan";
  }
  const secondOctet = /^172\.(\d+)\./u.exec(host);
  if (secondOctet) {
    const value = Number(secondOctet[1]);
    if (value >= 16 && value <= 31) {
      return "lan";
    }
  }
  return "public";
}

/**
 * 解析「这次录音会发往哪里」。
 *
 * - 钉死了 `sttProviderId` 且能在候选里找到 → 那个服务商：有可解析 baseUrl 就明说端点，
 *   没有就只报名字（端点缺失可能是没配对，界面不替它编一个）；
 * - 自动路由且只有一个候选 → 结果确定，同上明说端点；
 * - 自动路由且候选多于一个 → 只列候选名。UI 不复刻 CLI 的路由顺序，猜错就是骗人；
 * - 没有候选（配置没加载，或没有任何服务商勾了「语音转写」）→ null，界面不显示去向。
 */
export function resolveVoiceTranscriptionDestination(
  voice: VoiceSettings | undefined,
  candidates: readonly VoiceTranscriptionCandidate[],
): VoiceTranscriptionDestination | null {
  if (candidates.length === 0) {
    return null;
  }
  const pinnedId = voice?.sttProviderId?.trim() ?? "";
  const pinned = pinnedId ? candidates.find((candidate) => candidate.providerId === pinnedId) : undefined;
  const target = pinned ?? (candidates.length === 1 ? candidates[0] : undefined);
  if (target) {
    const endpoint = voiceEndpointView(target.baseUrl);
    if (endpoint) {
      return { kind: "endpoint", host: endpoint.host, scope: endpoint.scope };
    }
    return { kind: "providers", labels: [target.label] };
  }
  return { kind: "providers", labels: candidates.map((candidate) => candidate.label) };
}
