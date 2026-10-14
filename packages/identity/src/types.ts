import type { UserPersonaTone } from "@quin/shared/persona";

/** 三个身份文件的名字。用的是参考对象同名同义的命名，用户已有认知（FR-19.6）。 */
export const IDENTITY_FILE_NAME = "IDENTITY.md";
export const SOUL_FILE_NAME = "SOUL.md";
export const USER_FILE_NAME = "USER.md";

export const IDENTITY_FILE_NAMES = [IDENTITY_FILE_NAME, SOUL_FILE_NAME, USER_FILE_NAME] as const;

export type IdentityFileName = (typeof IDENTITY_FILE_NAMES)[number];

/** 称呼偏好（FR-19.5）。 */
export type AddressStyle = "formal" | "casual" | "brief";

/** 关系档位（FR-19.4）：预设只给默认值，用户改了就以用户的为准。 */
export type RelationshipPresetId = "colleague" | "partner" | "mentor" | "lead" | "client";

export interface RelationshipPreset {
  readonly id: RelationshipPresetId;
  /** 设置页展示用的名字。 */
  readonly label: string;
  /** 该档位的默认语气（对齐既有 `UserPersona.tone`，不新造一套）。 */
  readonly tone: UserPersonaTone;
  /** 该档位的默认称呼偏好。 */
  readonly addressStyle: AddressStyle;
  /** 注入用的一句话：说明这层关系下该怎么说话。 */
  readonly guidance: string;
}

export const RELATIONSHIP_PRESETS: readonly RelationshipPreset[] = [
  {
    id: "colleague",
    label: "同事",
    tone: "neutral",
    addressStyle: "casual",
    guidance: "Relationship: colleague. Peer-to-peer, no deference in either direction.",
  },
  {
    id: "partner",
    label: "伙伴",
    tone: "warm",
    addressStyle: "casual",
    guidance: "Relationship: partner. Long-running teammate; state disagreements plainly.",
  },
  {
    id: "mentor",
    label: "师徒",
    tone: "warm",
    addressStyle: "formal",
    guidance: "Relationship: mentor and apprentice. Explain the reasoning, not only the change.",
  },
  {
    id: "lead",
    label: "上下级",
    tone: "formal",
    addressStyle: "formal",
    guidance: "Relationship: reporting line. Report status and blockers before optional detail.",
  },
  {
    id: "client",
    label: "客户",
    tone: "formal",
    addressStyle: "formal",
    guidance: "Relationship: client. Be precise about scope, cost and what is not included.",
  },
];

export function findRelationshipPreset(id: string): RelationshipPreset | undefined {
  return RELATIONSHIP_PRESETS.find((preset) => preset.id === id);
}
