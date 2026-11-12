import { getQuinCopy } from "@quin/i18n";

/**
 * 拒绝开启轮次时的用户可读文案（PRD-Quin-Work.md FR-10.6）。
 *
 * 预算阻断要给**可操作的下一步**（调高上限 / 改成提醒），而不是把内部枚举
 * `budget_exceeded` 直接抛到界面上——用户看到的应该是"怎么办"，不是"哪个分支"。
 * 其它原因保持原来的机器可读文本，避免改动既有排障口径。
 *
 * 单独成文件而不是留在某一个调用点：legacy `session/send` 与 v4 `prompt/send`
 * 是两个入口，文案只能有一份。归属放在 v4 目录（旧目录留薄壳），避免 v4 反向
 * import 旧协议。
 */
export function describePromptAdmissionRejection(reason: string): string {
  if (reason === "budget_exceeded") return getQuinCopy().cli.errors.budgetExceeded();
  return `Prompt admission rejected: ${reason}`;
}
