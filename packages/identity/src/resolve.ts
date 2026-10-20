import {
  DEFAULT_ASSISTANT_NAME,
  type UserPersona,
  type UserPersonaAutonomy,
  type UserPersonaTone,
} from "@quin/shared/persona";
import {
  type BehaviorParseResult,
  type DroppedBehaviorEntry,
  type EffectiveBehavior,
  parseBehavior,
  proactivenessToAutonomy,
} from "./behavior.js";
import { type AddressStyle, findRelationshipPreset, type RelationshipPreset } from "./types.js";
import {
  readAssistantName,
  readIdentityBody,
  readSoulFields,
  readUserFields,
} from "./documents.js";
import { type IdentityScanHit, scanIdentitySections } from "./scan.js";

/**
 * 把三个身份文件 + 设置页的显式值解析成一份**唯一的**身份快照（PRD-Quin-Work.md FR-19）。
 *
 * 优先级是字段级的（FR-19.25）：**设置页显式设置 > 身份文件 > 默认值**。
 * 之所以强调"字段级"：用户可能在设置页只填了称呼，而人设来自文件；
 * 整份覆盖会让"我只改了一处"变成"其它全没了"。
 *
 * 不编造（FR-19.2）：没配置称呼时 `userAddress` 是 `undefined`，
 * 这里**不会**用任何占位符顶上——消费方拿到 undefined 就必须不带称呼地说话。
 */

export interface IdentityFileContents {
  readonly identity: string | null;
  readonly soul: string | null;
  readonly user: string | null;
}

/** 设置页显式写入的值（FR-19.25）。空串按"没设置"处理。 */
export interface IdentityOverlay {
  readonly assistantName?: string;
  readonly userAddress?: string;
  readonly tone?: UserPersonaTone;
  readonly autonomy?: UserPersonaAutonomy;
}

export type IdentityFieldSource = "setting" | "file" | "default" | "unset";

export interface IdentityWarning {
  readonly code: string;
  readonly source: "IDENTITY.md" | "SOUL.md" | "USER.md" | "全局";
  readonly message: string;
}

export interface ResolvedSoul {
  readonly name: string;
  readonly prompt: string;
  readonly keepCodingInstructions?: boolean;
}

export interface IdentitySnapshot {
  readonly assistantName: string;
  readonly assistantNameSource: IdentityFieldSource;
  /** 未配置时为 `undefined`——**不要**在这里或下游填占位称呼。 */
  readonly userAddress?: string;
  readonly userAddressSource: IdentityFieldSource;
  readonly selfIntroduction?: string;
  readonly soul?: ResolvedSoul;
  readonly relationship?: RelationshipPreset;
  readonly addressStyle?: AddressStyle;
  readonly allowAssistantToAddressUser: boolean;
  readonly userProfile?: string;
  readonly behavior: EffectiveBehavior;
  readonly behaviorDropped: readonly DroppedBehaviorEntry[];
  readonly behaviorClamped: readonly { key: string; from: string; to: string }[];
  /** 与既有 `UserPersona` 对齐，供现有注入路径复用（`buildUserPersonaContent`）。 */
  readonly persona: UserPersona;
  readonly autonomySource: "setting" | "file" | "unset";
  readonly scanHits: readonly (IdentityScanHit & { readonly source: string })[];
  readonly warnings: readonly IdentityWarning[];
}

export interface ResolveIdentityOptions {
  readonly files: IdentityFileContents;
  readonly overlay?: IdentityOverlay;
  /** 调用方声明为可用的工具名；`preferredToolOrder` 只能排列其中的工具（FR-19.21）。 */
  readonly availableTools?: ReadonlySet<string>;
}

export function resolveIdentity(options: ResolveIdentityOptions): IdentitySnapshot {
  const { files, overlay, availableTools } = options;
  const warnings: IdentityWarning[] = [];

  const identity = files.identity === null ? undefined : readAssistantName(files.identity);
  const soul = files.soul === null ? undefined : readSoulFields(files.soul);
  const user = files.user === null ? undefined : readUserFields(files.user);

  pushWarnings(warnings, "IDENTITY.md", identity?.warnings);
  pushWarnings(warnings, "SOUL.md", soul?.warnings);
  pushWarnings(warnings, "USER.md", user?.warnings);

  const assistantName = resolveAssistantName(identity?.fields.name, overlay?.assistantName);
  const userAddress = resolveUserAddress(user?.fields.address, overlay?.userAddress);

  const relationshipId = user?.fields.relationship;
  const relationship = relationshipId ? findRelationshipPreset(relationshipId) : undefined;
  if (relationshipId && !relationship) {
    warnings.push({
      code: "unknown-relationship",
      source: "USER.md",
      message: `关系档位「${relationshipId}」不存在，已忽略（可用：colleague / partner / mentor / lead / client）。`,
    });
  }

  const addressStyle = resolveAddressStyle(user?.fields.addressStyle, relationship, warnings);
  const behaviorResult: BehaviorParseResult = parseBehavior(soul?.fields.behavior, {
    availableTools,
  });

  const soulBody = files.soul === null ? "" : readIdentityBody(files.soul).trim();
  const resolvedSoul: ResolvedSoul | undefined =
    soulBody.length > 0 || soul?.fields.name !== undefined
      ? {
          name: soul?.fields.name ?? "自定义",
          prompt: soulBody,
          ...(soul?.fields.keepCodingInstructions === undefined
            ? {}
            : { keepCodingInstructions: soul.fields.keepCodingInstructions }),
        }
      : undefined;

  const selfIntroduction = readTrimmedBody(files.identity);
  const userProfile = readTrimmedBody(files.user);

  const autonomy = resolveAutonomy(overlay?.autonomy, behaviorResult.behavior);
  const tone = resolveTone(overlay?.tone, relationship);

  const scanHits = scanIdentitySections([
    { source: "SOUL.md", text: soulBody.length > 0 ? soulBody : undefined },
    { source: "USER.md", text: userProfile },
    { source: "IDENTITY.md", text: selfIntroduction },
  ]);
  for (const hit of scanHits) {
    if (hit.severity === "high") {
      warnings.push({
        code: `scan-${hit.id}`,
        source: hit.source as IdentityWarning["source"],
        message: `${hit.source} 第 ${hit.line} 行看起来像提示词注入（${hit.label}）：${hit.excerpt}`,
      });
    }
  }

  const persona: UserPersona = {
    assistantName: assistantName.value,
    ...(userAddress.value === undefined ? {} : { userName: userAddress.value }),
    ...(tone === undefined ? {} : { tone }),
    ...(autonomy.value === undefined ? {} : { autonomy: autonomy.value }),
  };

  return {
    assistantName: assistantName.value,
    assistantNameSource: assistantName.source,
    ...(userAddress.value === undefined ? {} : { userAddress: userAddress.value }),
    userAddressSource: userAddress.source,
    ...(selfIntroduction === undefined ? {} : { selfIntroduction }),
    ...(resolvedSoul === undefined ? {} : { soul: resolvedSoul }),
    ...(relationship === undefined ? {} : { relationship }),
    ...(addressStyle === undefined ? {} : { addressStyle }),
    allowAssistantToAddressUser: user?.fields.allowAssistantToAddressUser ?? true,
    ...(userProfile === undefined ? {} : { userProfile }),
    behavior: behaviorResult.behavior,
    behaviorDropped: behaviorResult.dropped,
    behaviorClamped: behaviorResult.clamped,
    persona,
    autonomySource: autonomy.source,
    scanHits,
    warnings,
  };
}

function resolveAssistantName(
  fromFile: string | undefined,
  fromSetting: string | undefined,
): { value: string; source: IdentityFieldSource } {
  const setting = fromSetting?.trim();
  if (setting) return { value: setting, source: "setting" };
  if (fromFile) return { value: fromFile, source: "file" };
  // 助手名有产品默认值（DEFAULT_ASSISTANT_NAME）：产品自己的名字不算"编造"（FR-19.1）。
  return { value: DEFAULT_ASSISTANT_NAME, source: "default" };
}

function resolveUserAddress(
  fromFile: string | undefined,
  fromSetting: string | undefined,
): { value?: string; source: IdentityFieldSource } {
  const setting = fromSetting?.trim();
  if (setting) return { value: setting, source: "setting" };
  if (fromFile) return { value: fromFile, source: "file" };
  return { source: "unset" };
}

function resolveTone(
  fromSetting: UserPersonaTone | undefined,
  relationship: RelationshipPreset | undefined,
): UserPersonaTone | undefined {
  return fromSetting ?? relationship?.tone;
}

function resolveAutonomy(
  fromSetting: UserPersonaAutonomy | undefined,
  behavior: EffectiveBehavior,
): { value?: UserPersonaAutonomy; source: "setting" | "file" | "unset" } {
  if (fromSetting) return { value: fromSetting, source: "setting" };
  if (behavior.proactiveness) {
    return { value: proactivenessToAutonomy(behavior.proactiveness), source: "file" };
  }
  return { source: "unset" };
}

function resolveAddressStyle(
  fromFile: string | undefined,
  relationship: RelationshipPreset | undefined,
  warnings: IdentityWarning[],
): AddressStyle | undefined {
  if (fromFile) {
    if (fromFile === "formal" || fromFile === "casual" || fromFile === "brief") return fromFile;
    warnings.push({
      code: "unknown-address-style",
      source: "USER.md",
      message: `称呼偏好「${fromFile}」无效，已忽略（可用：formal / casual / brief）。`,
    });
    return relationship?.addressStyle;
  }
  return relationship?.addressStyle;
}

function readTrimmedBody(content: string | null): string | undefined {
  if (content === null) return undefined;
  const trimmed = readIdentityBody(content).trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function pushWarnings(
  target: IdentityWarning[],
  source: IdentityWarning["source"],
  messages: readonly string[] | undefined,
): void {
  for (const message of messages ?? []) {
    target.push({ code: "document", source, message });
  }
}
