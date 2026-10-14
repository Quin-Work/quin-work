// ============================================================
// User Persona Section Builder（PRD-Luan-Work.md N7 称呼与身份）
// ============================================================

import { buildUserPersonaContent, type UserPersona } from "@luan/shared";
import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";

/**
 * 把"称呼与身份"变成一段稳定的 system 段。
 *
 * **文本本身在 `@luan/shared`**（见 `packages/shared/src/persona.ts`）：设置界面要把同一段文字
 * 原样预览给用户，两处各写一份的漂移形态是"界面给我看的是 A、模型收到的是 B"，
 * 而用户没有任何办法发现。这里只负责把它包装成 context section。
 */
export function buildUserPersonaSection(persona: UserPersona | undefined): ContextSection | null {
  const content = buildUserPersonaContent(persona);
  if (!content) return null;

  return {
    name: "Addressing and Work Style",
    source: "user_persona",
    // 语气与"何时先问"属于**稳定**行为约束，不该被压缩当成动态上下文丢掉。
    cacheHint: "stable",
    chars: content.length,
    content,
    injectionTarget: "system",
    preview: content.slice(0, 100),
    tokens: estimateTokens(content),
  };
}

export type { UserPersona, UserPersonaAutonomy, UserPersonaTone } from "@luan/shared";
