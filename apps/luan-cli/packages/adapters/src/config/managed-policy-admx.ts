import {
  BOOLEAN_POLICY_KEYS,
  MANAGED_POLICY_REGISTRY_KEY,
  REGISTRY_VALUE_MAP,
} from "./managed-policy.js";

/**
 * Windows 组策略模板（ADMX/ADML）的生成（PRD-Luan-Work.md FR-9.11）。
 *
 * 企业里"把托管策略推下去"的常规做法是组策略：管理员更愿意在 GPMC 里勾一个开关，
 * 而不是手写 JSON 再分发文件。**模板按 `REGISTRY_VALUE_MAP` 生成**——模板与读取各写一份映射的
 * 后果是"组策略里配了、程序读不到"，而管理员只会怀疑自己配错了。
 *
 * 两条刻意的取舍：
 * - **键路径用 `Software\Policies\Luan`**（不带 HKLM 前缀）：ADMX 的 `key` 属性本来就相对机器根，
 *   与读取侧拼出来的 `HKLM\SOFTWARE\Policies\Luan` 是同一处；
 * - **列表类值用文本元素**（逗号分隔）而不是枚举：`DisallowedTools` 里是工具名（自由字符串），
 *   枚举没法穷举；帮助文本里写明语法。
 */

/** ADMX 的 `key` 属性：相对机器根，不带 `HKLM\`。 */
export const ADMX_POLICY_KEY = "Software\\Policies\\Luan";

/** 生成结果：两个语言各自的 ADML，加上 ADMX 本身。 */
export interface AdmxTemplate {
  readonly admx: string;
  readonly adml: { readonly "en-US": string; readonly "zh-CN": string };
  /** 值名 → 该值的用途说明（与 ADML 的字符串 id 对应）。 */
  readonly valueNames: readonly string[];
}

interface ValueHelp {
  readonly en: string;
  readonly zh: string;
}

const VALUE_HELP: Record<string, ValueHelp> = {
  AllowedPermissionModes: {
    en: "Comma-separated allowlist of permission modes (plan, build, edit, yolo, auto). Pair it with FallbackMode; ask the user to pick the most permissive allowed one.",
    zh: "允许的权限模式白名单，逗号分隔（plan、build、edit、yolo、auto）。必须与 FallbackMode 一起给出；建议填白名单里最宽松的那个。",
  },
  CaCertFile: {
    en: "Path to a PEM CA certificate used for outbound HTTPS. Pins the trust anchor for this machine.",
    zh: "出网 HTTPS 使用的 PEM CA 证书路径，用于钉住这台机器的信任锚。",
  },
  DisableMcp: { en: "Disable MCP servers for sessions on this machine.", zh: "在这台机器上禁用 MCP 服务器。" },
  DisableMemory: { en: "Disable project memory.", zh: "禁用项目记忆。" },
  DisablePlugins: { en: "Disable plugins and marketplaces.", zh: "禁用插件与市场。" },
  DisallowedTools: {
    en: "Comma-separated tool names that may never run (for example: Bash(git push *),WebFetch). Unioned with the user's own list.",
    zh: "永不允许运行的工具名，逗号分隔（例如 Bash(git push *),WebFetch）。与用户自己的清单取并集。",
  },
  FallbackMode: {
    en: "Mode to use when the requested one is not in AllowedPermissionModes.",
    zh: "当用户请求的模式不在白名单里时改用的模式。",
  },
  ForbidAutoApproveHighRisk: {
    en: "Never auto-approve high-risk operations. This setting can only make things stricter.",
    zh: "永不自动放行高风险操作。该设置只会让限制更严。",
  },
  ForbidMediumRiskInAuto: {
    en: "Do not auto-approve medium-risk operations in auto mode.",
    zh: "在 auto 模式下不自动放行中风险操作。",
  },
  HttpProxy: { en: "HTTP(S) proxy for all outbound requests from this machine.", zh: "这台机器所有出网的 HTTP(S) 代理。" },
  RequireSandbox: {
    en: "Require the OS sandbox: sessions work on a sandboxed workspace copy and users cannot turn it off.",
    zh: "强制开启 OS 沙箱：会话在沙箱工作副本里干活，用户不能关闭它。",
  },
};

function escapeXmlAttribute(value: string): string {
  return value.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");
}

/** 每个值在 ADMX 里对应的元素形态（布尔=开关、字符串/列表=文本框）。 */
function policyElement(valueName: string, policyKey: string): string {
  const attribute = ["displayName", "explainText"].map((name) => `$(string.${valueName}_${name})`).join(" ");
  const head =
    `      <policy name="${escapeXmlAttribute(valueName)}" class="Machine" ` +
    `${attribute} key="${escapeXmlAttribute(ADMX_POLICY_KEY)}" valueName="${escapeXmlAttribute(valueName)}">`;
  const tail = "      </policy>";
  if (BOOLEAN_POLICY_KEYS.has(policyKey)) {
    return [
      head,
      '        <parentCategory ref="Luan"/>',
      '        <supportedOn ref="SUPPORTED_Luan"/>',
      "        <enabledValue><decimal value=\"1\"/></enabledValue>",
      "        <disabledValue><decimal value=\"0\"/></disabledValue>",
      tail,
    ].join("\n");
  }
  // 字符串与列表都走文本框：列表用逗号分隔，语法写在帮助文本里（枚举没法穷举工具名）。
  return [
    head,
    '        <parentCategory ref="Luan"/>',
    '        <supportedOn ref="SUPPORTED_Luan"/>',
    "        <elements>",
    `          <text id="${escapeXmlAttribute(valueName)}" valueName="${escapeXmlAttribute(valueName)}" required="true"/>`,
    "        </elements>",
    tail,
  ].join("\n");
}

/**
 * 生成 ADMX + 两个语言的 ADML。
 *
 * 生成的模板可以直接放进 GPMC 的 PolicyDefinitions 目录；`valueNames` 回传是为了让调用方
 * （安装脚本、doctor）能校验"模板覆盖了读取侧认识的全部值"。
 */
export function buildAdmxTemplate(input: { readonly displayName?: string } = {}): AdmxTemplate {
  const displayName = input.displayName ?? "Luan Work";
  const valueNames = Object.keys(REGISTRY_VALUE_MAP);
  const policies = valueNames
    .map((valueName) => policyElement(valueName, REGISTRY_VALUE_MAP[valueName as keyof typeof REGISTRY_VALUE_MAP]))
    .join("\n");
  const admx = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<policyDefinitions revision="1.0" schemaVersion="1.0"',
    '  xmlns:xsd="http://www.w3.org/2001/XMLSchema"',
    '  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    "  <policyNamespaces>",
    '    <target prefix="luan" namespace="Luan.Policies" />',
    '    <using prefix="windows" namespace="Microsoft.Policies.Windows" />',
    "  </policyNamespaces>",
    "  <resources minRequiredRevision=\"1.0\" />",
    "  <categories>",
    `    <category name="Luan" displayName="$(string.Category_Luan)"/>`,
    "  </categories>",
    '  <supportedOn><definition name="SUPPORTED_Luan" displayName="$(string.SUPPORTED_Luan)"/></supportedOn>',
    "  <policies>",
    policies,
    "  </policies>",
    "</policyDefinitions>",
    "",
  ].join("\n");

  const adml = (language: "en-US" | "zh-CN"): string => {
    const pick = (help: ValueHelp): string => (language === "zh-CN" ? help.zh : help.en);
    const strings = [
      '    <string id="Category_Luan">' + (language === "zh-CN" ? "Luan Work" : "Luan Work") + "</string>",
      '    <string id="SUPPORTED_Luan">' +
        (language === "zh-CN" ? "Luan Work（全部版本）" : "Luan Work (all versions)") +
        "</string>",
      ...valueNames.flatMap((valueName) => {
        const help = VALUE_HELP[valueName];
        // 显示名就用值名本身：它正是管理员要在注册表里看到的那个名字，
        // 起一个更好听的别名反而会让两边对不上；人话解释放在 explainText。
        return [
          `    <string id="${valueName}_displayName">${valueName}</string>`,
          `    <string id="${valueName}_explainText">${help ? pick(help) : valueName}</string>`,
        ];
      }),
    ].join("\n");
    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      `<policyDefinitionResources revision="1.0" schemaVersion="1.0" xml:lang="${language}">`,
      "  <displayName>" + displayName + "</displayName>",
      "  <description>" + displayName + " managed policy</description>",
      "  <resources>",
      "  <stringTable>",
      strings,
      "  </stringTable>",
      "  <presentationTable />",
      "  </resources>",
      "</policyDefinitionResources>",
      "",
    ].join("\n");
  };

  return { admx, adml: { "en-US": adml("en-US"), "zh-CN": adml("zh-CN") }, valueNames };
}

/** 供文档与 doctor 复用：模板里那条注册表路径（与读取侧同一处）。 */
export const ADMX_REGISTRY_KEY_LABEL = MANAGED_POLICY_REGISTRY_KEY;
