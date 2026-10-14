import { createHash } from "node:crypto";
import { MACOS_POLICY_PREFERENCES_DOMAIN, parseManagedPolicy, type ManagedPolicy, type ManagedPolicyParse } from "./managed-policy.js";

/**
 * macOS 的托管策略载体（PRD-Luan-Work.md FR-9.11）。
 *
 * macOS 上没有注册表，MDM 下发的标准载体是**配置描述文件**（`.mobileconfig`）里的
 * `com.apple.ManagedClient.preferences` 载荷：它把一组键值**强制**写进某个偏好域
 * （这里就是 {@link MACOS_POLICY_PREFERENCES_DOMAIN}）。所以这个模块有两半：
 *
 * 1. **生成**（`buildMacosPolicyProfile`）：把一份策略序列化成可被
 *    `profiles install -path`/MDM 推送的描述文件；
 * 2. **读取**（`policyFromPreferenceValues`）：把偏好域里的键值收回到
 *    `ManagedPolicy`，与策略文件走**同一个** `parseManagedPolicy` 校验。
 *
 * 两条刻意的取舍：
 * - **生成前先跑一遍 `parseManagedPolicy`**：自己发的描述文件被自己拒收是最难查的一类
 *   故障（管理员只看到"策略没生效"）。宁可生成时就报错。
 * - **UUID 由内容推导**（`sha256`），不是随机：同一份策略重复生成得到同一个标识，
 *   MDM 重推时是**替换**而不是又装一个描述文件；随机 UUID 会让机器上堆一串同名描述文件。
 */

/** 描述文件写入的偏好域：Luan 在 macOS 上的托管偏好位置。 */
export const MACOS_POLICY_PROFILE_EXTENSION = ".mobileconfig";

/** macOS 描述文件里承载"强制偏好"的载荷类型（Apple 的 ManagedClient 载荷）。 */
export const MACOS_POLICY_PAYLOAD_TYPE = "com.apple.ManagedClient.preferences";

export interface MacosPolicyProfileInput {
  /** 策略内容：键名就是偏好域里的键名（与策略文件同一套 schema）。 */
  readonly policies: ManagedPolicy;
  readonly organization?: string | undefined;
  readonly displayName?: string | undefined;
}

export type MacosPolicyProfileBuild =
  | {
      readonly ok: true;
      readonly profile: string;
      readonly domain: string;
      readonly profileUuid: string;
      readonly payloadUuid: string;
      /** 描述文件里确实写进去的策略键（按字典序）。 */
      readonly policyKeys: readonly string[];
    }
  | { readonly ok: false; readonly reason: string };

function escapeXmlText(value: string): string {
  return value.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");
}

/**
 * 内容 → UUID。
 *
 * 形状上是一个 v4 UUID（macOS 只要求它是 UUID），但**取值完全由输入决定**：同样的策略
 * 反复生成得到同样的标识，便于"重推即替换"。版本/变体位按标准置位，免得严格的工具链拒收。
 */
function deterministicUuid(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex").slice(0, 32).split("");
  hex[12] = "4";
  const variant = Number.parseInt(hex[16] as string, 16);
  hex[16] = ((variant & 0x3) | 0x8).toString(16);
  const text = hex.join("");
  return [text.slice(0, 8), text.slice(8, 12), text.slice(12, 16), text.slice(16, 20), text.slice(20, 32)].join("-");
}

/** 偏好值的 plist 序列化：只认布尔、字符串、字符串数组（`ManagedPolicy` 全部字段都落在这三类）。 */
function plistValue(key: string, value: unknown): string | { readonly reason: string } {
  if (typeof value === "boolean") return value ? "<true/>" : "<false/>";
  if (typeof value === "string") return `<string>${escapeXmlText(value)}</string>`;
  if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
    const items = value.map((entry) => `                <string>${escapeXmlText(entry as string)}</string>`).join("\n");
    return ["<array>", items, "              </array>"].join("\n");
  }
  return { reason: `策略键 ${key} 的值既不是布尔也不是字符串/字符串数组：${JSON.stringify(value)}` };
}

/**
 * 生成描述文件（`.mobileconfig`）。
 *
 * 描述文件里同一条策略会出现在两处标识里（profile 与 payload 各一个 UUID），这是 macOS 的要求；
 * 两个标识由不同的种子推导，保证不相等。
 */
export function buildMacosPolicyProfile(input: MacosPolicyProfileInput): MacosPolicyProfileBuild {
  // 先按读取侧的同一套规则校验：生成的描述文件必须能被自己收下。
  const parsed = parseManagedPolicy(input.policies);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };

  const entries = Object.entries(parsed.policy).filter(([, value]) => value !== undefined);
  const policyKeys = entries.map(([key]) => key).sort();
  const settings: string[] = [];
  for (const [key, value] of entries) {
    const serialized = plistValue(key, value);
    if (typeof serialized !== "string") return { ok: false, reason: serialized.reason };
    settings.push(`              <key>${escapeXmlText(key)}</key>`, `              ${serialized}`);
  }

  const canonical = JSON.stringify(entries.sort(([left], [right]) => (left < right ? -1 : 1)));
  const displayName = input.displayName ?? "Luan Work";
  const organization = input.organization ?? displayName;
  const profileUuid = deterministicUuid(`${MACOS_POLICY_PREFERENCES_DOMAIN}|profile|${canonical}`);
  const payloadUuid = deterministicUuid(`${MACOS_POLICY_PREFERENCES_DOMAIN}|payload|${canonical}`);
  const payloadIdentifier = `${MACOS_POLICY_PREFERENCES_DOMAIN}.policy.${payloadUuid.replace(/-/gu, "").slice(0, 12)}`;

  const profile = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    "<dict>",
    "  <key>PayloadContent</key>",
    "  <array>",
    "    <dict>",
    `      <key>PayloadType</key><string>${MACOS_POLICY_PAYLOAD_TYPE}</string>`,
    "      <key>PayloadVersion</key><integer>1</integer>",
    `      <key>PayloadIdentifier</key><string>${payloadIdentifier}</string>`,
    `      <key>PayloadUUID</key><string>${payloadUuid}</string>`,
    `      <key>PayloadDisplayName</key><string>${escapeXmlText(displayName)} 托管策略</string>`,
    "      <key>PayloadDescription</key>",
    `      <string>由 Luan Work 生成：把托管策略强制写入偏好域 ${MACOS_POLICY_PREFERENCES_DOMAIN}。</string>`,
    `      <key>PayloadOrganization</key><string>${escapeXmlText(organization)}</string>`,
    "      <key>PayloadContent</key>",
    "      <dict>",
    `        <key>${MACOS_POLICY_PREFERENCES_DOMAIN}</key>`,
    "        <dict>",
    "          <key>Forced</key>",
    "          <array>",
    "            <dict>",
    "              <key>mcx_preference_settings</key>",
    "              <dict>",
    ...settings,
    "              </dict>",
    "            </dict>",
    "          </array>",
    "        </dict>",
    "      </dict>",
    "    </dict>",
    "  </array>",
    "  <key>PayloadType</key><string>Configuration</string>",
    "  <key>PayloadVersion</key><integer>1</integer>",
    `  <key>PayloadIdentifier</key><string>${MACOS_POLICY_PREFERENCES_DOMAIN}.profile</string>`,
    `  <key>PayloadUUID</key><string>${profileUuid}</string>`,
    `  <key>PayloadDisplayName</key><string>${escapeXmlText(displayName)}</string>`,
    `  <key>PayloadOrganization</key><string>${escapeXmlText(organization)}</string>`,
    "  <key>PayloadRemovalDisallowed</key><false/>",
    "</dict>",
    "</plist>",
    "",
  ].join("\n");

  return {
    ok: true,
    payloadUuid,
    policyKeys,
    profile,
    profileUuid,
    domain: MACOS_POLICY_PREFERENCES_DOMAIN,
  };
}
