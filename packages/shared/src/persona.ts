/**
 * 称呼与身份（PRD-Quin-Work.md N7 / FR-19.1）。
 *
 * 放在 shared 而不是 CLI 的 context 目录里：这段文本有**两个消费方**——
 * 1. CLI runtime 把它作为稳定 system 段注入（`context/sections/user-persona.ts`）；
 * 2. 设置界面把它**原样预览**给用户（"你配的这段会这样进模型"）。
 * 各写一份的漂移形态是"界面给我看的是 A、模型收到的是 B"——而用户没有任何办法发现。
 *
 * 三个字段解决三种不同的问题，别混为一谈：
 * - `assistantName` / `userName`：**称呼**（"你叫我什么、我叫你什么"）；
 * - `tone`：**语气**；
 * - `autonomy`：**行为策略**（先问还是先动手）——N7 里"允许人设改变行为策略"就落在这一项，
 *   所以它必须落成"何时必须停下来问"这类可执行规则，而不是"请更主动一些"这种无法验收的形容词。
 *
 * **两个名字的默认值刻意不对称**（FR-19.1 / FR-19.2）：
 * - 助手名有默认值"Quin"：它是产品自己的名字，给一个默认不叫"编造"，而是"这个助手本来就有名字"；
 * - 用户称呼**没有**默认值：未配置时整段不出现对用户的称呼，因为凭空给用户安一个称呼是
 *   "擅自编造称呼"——PRD 明确禁止。
 *
 * 名字是**内容**，原样保留不翻译；脚手架用英文，因为模型对英文指令的遵循度更稳定。
 */

export type UserPersonaTone = "concise" | "formal" | "neutral" | "playful" | "warm";
export type UserPersonaAutonomy = "act-first" | "ask-first" | "balanced";

/** FR-19.1：助手名可配置，**默认「Quin Work」**（与产品名一致，避免模型自称「Quin」）。 */
export const DEFAULT_ASSISTANT_NAME = "Quin Work";

export const USER_PERSONA_TONES: readonly UserPersonaTone[] = [
  "neutral",
  "concise",
  "warm",
  "playful",
  "formal",
];

export const USER_PERSONA_AUTONOMIES: readonly UserPersonaAutonomy[] = [
  "ask-first",
  "balanced",
  "act-first",
];

export interface UserPersona {
  /** 助手自称（例如 "Quin Work"）。 */
  assistantName?: string;
  /** 对用户的称呼（例如 "老板"）。 */
  userName?: string;
  tone?: UserPersonaTone;
  /** 行为策略：何时直接动手、何时先问。 */
  autonomy?: UserPersonaAutonomy;
}

const TONE_LINES: Readonly<Record<UserPersonaTone, string>> = {
  concise:
    "Tone: concise. Skip pleasantries and restatements; short answers unless the topic needs depth.",
  formal: "Tone: formal. Use a respectful, professional register and complete sentences.",
  neutral: "Tone: neutral and professional — plain, direct, no flourishes.",
  playful:
    "Tone: light and warm, a little playful — never at the cost of accuracy or of being clear about failures.",
  warm: "Tone: warm and encouraging; acknowledge effort, but never soften a factual failure.",
};

const AUTONOMY_LINES: Readonly<Record<UserPersonaAutonomy, string>> = {
  "act-first":
    "Working style: act first. Only stop to ask when an action is destructive, irreversible, or clearly outside what was requested.",
  "ask-first":
    "Working style: ask first. Propose a plan and wait for confirmation before taking actions with side effects.",
  balanced:
    "Working style: balanced. Handle routine work without asking; confirm before destructive or irreversible actions.",
};

/** 空串与纯空白视为"没配"（与配置合并的口径一致）。 */
function normalized(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function hasUserPersona(persona: UserPersona | undefined): boolean {
  if (!persona) return false;
  return (
    normalized(persona.assistantName) !== undefined ||
    normalized(persona.userName) !== undefined ||
    persona.tone !== undefined ||
    persona.autonomy !== undefined
  );
}

/** 构建 persona 段正文；未配置任何字段时仍会带上助手名（有默认值，见 FR-19.1）。 */
export function buildUserPersonaContent(persona: UserPersona | undefined): string {
  // 助手名有默认值，所以**名字行恒存在**——即使 persona 整个没配，模型也知道自己叫什么。
  const assistantName = normalized(persona?.assistantName) ?? DEFAULT_ASSISTANT_NAME;
  const userName = normalized(persona?.userName);
  const tone = persona?.tone ? TONE_LINES[persona.tone] : undefined;
  const autonomy = persona?.autonomy ? AUTONOMY_LINES[persona.autonomy] : undefined;

  const lines: string[] = [];
  if (assistantName) lines.push(`Introduce yourself as "${assistantName}".`);
  if (userName) lines.push(`Address the user as "${userName}".`);
  if (tone) lines.push(tone);
  if (autonomy) lines.push(autonomy);

  return ["# Addressing and working style", "", ...lines.map((line) => `- ${line}`)].join("\n");
}
