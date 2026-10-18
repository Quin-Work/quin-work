import { useState } from "react";
import type { PetInteraction } from "@quin/shared";

/** 单个问题的本地草稿：已选选项 + 自由文本。 */
interface QuestionDraft {
  selected: string[];
  custom: string;
}

const EMPTY_DRAFT: QuestionDraft = { selected: [], custom: "" };

/** 权限选项按变体着色；气泡固定浅色样式，不跟随主应用主题。 */
function permissionOptionBackground(variant: "allow" | "deny" | "neutral"): string {
  if (variant === "allow") return "var(--pet-accent-bg)";
  if (variant === "deny") return "var(--pet-deny-bg)";
  return "var(--pet-card)";
}

/** 结果回执文案：成功 / 已处理 / 失败。 */
function resultText(
  result: { status: "success" | "handled" | "failed"; message?: string },
): string {
  if (result.message) return result.message;
  if (result.status === "success") return "已提交";
  if (result.status === "handled") return "已处理";
  return "失败";
}

/**
 * 完整交互卡：permission 直接点选项提交；userInput 支持单选/多选与自定义文本。
 * 提交失败或等待回执期间禁用所有操作，避免重复发送。
 */
export function InteractionCard(props: {
  interaction: PetInteraction;
  busy: boolean;
  result: { status: "success" | "handled" | "failed"; message?: string } | null;
  onSubmit: (answer: Record<string, unknown>) => void;
}) {
  const { interaction, busy, result, onSubmit } = props;
  const [drafts, setDrafts] = useState<Record<number, QuestionDraft>>({});
  const [permissionFeedback, setPermissionFeedback] = useState("");

  const resultLine = result ? (
    <div
      role="status"
      style={{
        marginTop: 6,
        fontSize: 11,
        color: result.status === "failed" ? "#c5221f" : "#188038",
      }}
    >
      {resultText(result)}
    </div>
  ) : null;

  if (interaction.kind === "permission") {
    return (
      <div style={{ borderTop: "1px solid #f0f0f0", marginTop: 8, paddingTop: 8 }}>
        <div style={{ fontSize: 12, color: "var(--pet-muted)", marginBottom: 6 }}>{interaction.summary}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {interaction.options.map((option) => (
            <button
              key={option.optionId}
              type="button"
              disabled={busy}
              onClick={() =>
                onSubmit({
                  optionId: option.optionId,
                  // 只有用户真的填了补充说明才带上 freeText，避免提交空字符串。
                  ...(permissionFeedback.trim() ? { freeText: permissionFeedback.trim() } : {}),
                })
              }
              style={{
                height: 28,
                padding: "0 10px",
                borderRadius: 8,
                border: "1px solid #e0e0e0",
                background: permissionOptionBackground(option.variant),
                color: "var(--pet-text)",
                fontSize: 12,
                cursor: busy ? "default" : "pointer",
                opacity: busy ? 0.6 : 1,
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        {interaction.freeText ? (
          <input
            value={permissionFeedback}
            onChange={(event) => setPermissionFeedback(event.target.value)}
            placeholder="补充说明（可选）"
            maxLength={4096}
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: 26,
              marginTop: 6,
              border: "1px solid #e0e0e0",
              borderRadius: 6,
              padding: "0 8px",
              fontSize: 12,
              color: "var(--pet-text)",
              background: "var(--pet-card)",
            }}
          />
        ) : null}
        {resultLine}
      </div>
    );
  }

  /** 取某个问题的最终答案：已选选项 +（未重复的）自由文本。 */
  const valuesFor = (index: number): string[] => {
    const draft = drafts[index] ?? EMPTY_DRAFT;
    const custom = draft.custom.trim();
    return custom && !draft.selected.includes(custom)
      ? [...draft.selected, custom]
      : draft.selected;
  };

  const toggle = (index: number, value: string, multiSelect: boolean) => {
    setDrafts((current) => {
      const draft = current[index] ?? EMPTY_DRAFT;
      return {
        ...current,
        [index]: {
          ...draft,
          selected: multiSelect
            ? draft.selected.includes(value)
              ? draft.selected.filter((item) => item !== value)
              : [...draft.selected, value]
            : [value],
          // 单选语义与权威 ElicitationDialog 一致：选选项即放弃自由文本；
          // 多选允许选项与自定义答案组合。
          ...(multiSelect ? {} : { custom: "" }),
        },
      };
    });
  };

  const submit = () => {
    const answers: Record<string, string> = {};
    const content: Record<string, unknown> = {};
    interaction.questions.forEach((question, index) => {
      const values = valuesFor(index);
      if (values.length === 0) return;
      answers[question.question] = values.join(", ");
      content[`answer_${index}`] = question.multiSelect ? values : values[0];
    });
    content.answers = answers;
    // 单问题额外提供顶层 answer，兼容只读 answer 的解析方。
    if (interaction.questions.length === 1) {
      const values = valuesFor(0);
      if (values.length > 0) {
        content.answer = interaction.questions[0]?.multiSelect ? values : values[0];
      }
    }
    onSubmit({ action: "accept", content });
  };

  return (
    <div style={{ borderTop: "1px solid #f0f0f0", marginTop: 8, paddingTop: 8 }}>
      <div style={{ fontSize: 12, color: "var(--pet-muted)", marginBottom: 6 }}>{interaction.prompt}</div>
      {interaction.questions.map((question, index) => {
        const draft = drafts[index] ?? EMPTY_DRAFT;
        return (
          <div key={`${question.header}-${index}`} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: "var(--pet-text)", marginBottom: 4 }}>{question.question}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {question.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={busy}
                  title={option.description}
                  onClick={() => toggle(index, option.value, question.multiSelect)}
                  style={{
                    height: 26,
                    padding: "0 8px",
                    borderRadius: 8,
                    border: "1px solid #e0e0e0",
                    background: draft.selected.includes(option.value)
                      ? "var(--pet-accent-bg)"
                      : "var(--pet-card)",
                    color: "var(--pet-text)",
                    fontSize: 12,
                    cursor: busy ? "default" : "pointer",
                    opacity: busy ? 0.6 : 1,
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {interaction.freeText ? (
              <input
                value={draft.custom}
                onChange={(event) => {
                  const value = event.target.value;
                  setDrafts((current) => {
                    const previous = current[index] ?? EMPTY_DRAFT;
                    return {
                      ...current,
                      [index]: {
                        // 单选时输入自定义答案即取消已选选项；清空输入则保留原选择。
                        selected:
                          question.multiSelect || value === "" ? previous.selected : [],
                        custom: value,
                      },
                    };
                  });
                }}
                placeholder="其他答案"
                maxLength={4096}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: 26,
                  marginTop: 6,
                  border: "1px solid #e0e0e0",
                  borderRadius: 6,
                  padding: "0 8px",
                  fontSize: 12,
                  color: "var(--pet-text)",
                  background: "var(--pet-card)",
                }}
              />
            ) : null}
          </div>
        );
      })}
      <button
        type="button"
        disabled={busy}
        onClick={submit}
        style={{
          height: 28,
          padding: "0 12px",
          borderRadius: 8,
          border: 0,
          background: "var(--pet-primary-bg)",
          color: "var(--pet-primary-text)",
          fontSize: 12,
          cursor: busy ? "default" : "pointer",
          opacity: busy ? 0.6 : 1,
        }}
      >
        {busy ? "提交中…" : "提交"}
      </button>
      {resultLine}
    </div>
  );
}
