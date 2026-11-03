/**
 * 用量状态栏的结构化悬停面板：标题 + 键值行 + 可选底部说明。
 *
 * 与旧的单行字符串 tooltip 不同，面板沿用插件排版：标题 14px/600，正文 13px/1.55，
 * 所有行（标签与数值）统一左对齐，列间留 gap-x-6、行间 gap-y-1；颜色全部走主题变量
 * （foreground-subtle / border），不引入硬编码色值。
 */
/**
 * 面板内可着色的分档色。
 *
 * - danger / warning / success：红黄绿，语义与额度/上下文一致；
 * - info：既有蓝色语义（sky-500，200-300 t/s 档）；
 * - teal / violet-* / fuchsia：速度档位专用色（Tailwind 色板，项目无对应语义 token）。
 */
export type UsageStatusTone =
  | "danger"
  | "warning"
  | "success"
  | "info"
  | "teal"
  | "violet-400"
  | "violet-500"
  | "violet-600"
  | "violet-700"
  | "fuchsia"
  // 速度十档专用色（与 ZCode 插件既定色值一致，定义在 styles.css 的 --color-speed-N）。
  | "speed0"
  | "speed1"
  | "speed2"
  | "speed3"
  | "speed4"
  | "speed5"
  | "speed6"
  | "speed7"
  | "speed8"
  | "speed9";

/** 分档色 → Tailwind/主题 token；undefined 表示继承父级颜色。 */
export function usageStatusToneClass(tone: UsageStatusTone | undefined): string | undefined {
  switch (tone) {
    case "danger":
      return "text-destructive";
    case "warning":
      return "text-warning";
    case "success":
      return "text-success";
    case "info":
      return "text-sky-500";
    case "teal":
      return "text-teal-400";
    case "violet-400":
      return "text-violet-400";
    case "violet-500":
      return "text-violet-500";
    case "violet-600":
      return "text-violet-600";
    case "violet-700":
      return "text-violet-700";
    case "fuchsia":
      return "text-fuchsia-500";
    case "speed0":
      return "text-speed-0";
    case "speed1":
      return "text-speed-1";
    case "speed2":
      return "text-speed-2";
    case "speed3":
      return "text-speed-3";
    case "speed4":
      return "text-speed-4";
    case "speed5":
      return "text-speed-5";
    case "speed6":
      return "text-speed-6";
    case "speed7":
      return "text-speed-7";
    case "speed8":
      return "text-speed-8";
    // Ultra 档用从蓝到紫的渐变字（参考图里 ✦≥2000 Ultra 由蓝渐到紫）。
    case "speed9":
      return "bg-linear-to-r from-speed-4 to-speed-8 bg-clip-text text-transparent";
    default:
      return undefined;
  }
}

export interface UsageStatusDetailRow {
  label: string;
  value: string;
  /** 分段数值（如工具行的「N 次  时长」+ 红色错误段）；有值时优先于 value 渲染。 */
  valueParts?: ReadonlyArray<UsageStatusDetailNotePart>;
  /** 长文本行（如「口径」）左对齐；缺省右对齐，便于数值列对齐。 */
  align?: "start" | "end";
  /** 数值分档色，与状态栏格子的红/蓝/绿保持一致；缺省继承。 */
  tone?: UsageStatusTone;
}

/** 说明区的分段：逐段着色，段内空格由文案自带。 */
export interface UsageStatusDetailNotePart {
  text: string;
  tone?: UsageStatusTone;
}

export interface UsageStatusDetailModel {
  /** 面板标题，例如「本轮 · 2 次请求」。 */
  title: string;
  /** 标题分段（工具面板的错误数要单独染红）；有值时优先于 title 渲染。 */
  titleParts?: ReadonlyArray<UsageStatusDetailNotePart>;
  rows: readonly UsageStatusDetailRow[];
  /** 底部说明，带顶部分隔线；缺省时不渲染说明区。 */
  note?: string;
  /**
   * 宽面板：只有速度面板这类含长口径说明的才需要固定宽；
   * 其余面板按内容自适应（参考图里各面板宽度不同）。
   */
  wide?: boolean;
  /**
   * 分档对照行：渲染在键值表之下、底部说明之上，逐段着色。
   * 速度面板用它展示红/黄/绿/青/蓝/紫十档区间。
   */
  scaleParts?: ReadonlyArray<UsageStatusDetailNotePart>;
  /**
   * 口径类长说明：不是键值对，单独成块渲染（左侧标签 + 左对齐正文），
   * 避免塞进两列表格后随数值列右对齐。
   */
  description?: { label: string; text: string };
  /** 分段说明；有值时优先渲染它（逐段着色），否则回退到 note 字符串。 */
  noteParts?: ReadonlyArray<UsageStatusDetailNotePart>;
  /**
   * 空态单行文案（如工具 0 次时的「无工具调用记录」）。
   * 有值时替代键值表渲染，不再展示 rows。
   */
  emptyText?: string;
}

export function UsageStatusDetail(props: UsageStatusDetailModel) {
  // noteParts 优先：需要逐段着色时传分段；普通说明仍可只传 note 字符串。
  const noteParts =
    props.noteParts && props.noteParts.length > 0
      ? props.noteParts
      : props.note
        ? [{ text: props.note }]
        : undefined;
  return (
    <div
      className={
        props.wide
          ? "flex w-[34rem] max-w-[80vw] flex-col gap-1.5"
          : "flex w-auto min-w-56 max-w-[80vw] flex-col gap-1.5"
      }
    >
      <div className="text-ui-base font-semibold">
        {props.titleParts && props.titleParts.length > 0
          ? props.titleParts.map((part, index) => (
              <span key={`${index}-${part.text}`} className={usageStatusToneClass(part.tone)}>
                {part.text}
              </span>
            ))
          : props.title}
      </div>
      {props.emptyText ? (
        <p className="text-ui-caption leading-relaxed text-foreground-subtle">{props.emptyText}</p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-ui-caption leading-relaxed">
          {props.rows.map((row) => {
            const rowTone = usageStatusToneClass(row.tone);
            return (
              <div key={row.label} className="contents">
                <dt className="whitespace-nowrap text-foreground-subtle">{row.label}</dt>
                <dd
                  className={[
                    // 与插件一致：标签列与数值列都靠左，不右对齐。
                    "text-start tabular-nums",
                    rowTone,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {row.valueParts && row.valueParts.length > 0
                    ? row.valueParts.map((part, index) => (
                        <span
                          key={`${index}-${part.text}`}
                          className={usageStatusToneClass(part.tone)}
                        >
                          {part.text}
                        </span>
                      ))
                    : row.value}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {props.description ? (
        <div className="flex gap-6 text-ui-caption leading-relaxed">
          <span className="shrink-0 whitespace-nowrap text-foreground-subtle">
            {props.description.label}
          </span>
          <span className="min-w-0 flex-1 text-start">{props.description.text}</span>
        </div>
      ) : null}
      {props.scaleParts && props.scaleParts.length > 0 ? (
        <p className="flex flex-wrap gap-x-2 gap-y-0.5 text-ui-caption leading-relaxed text-foreground-subtle">
          {props.scaleParts.map((part, index) => (
            <span
              key={`${index}-${part.text}`}
              // 档位区间加粗；「颜色对照」这个引导标签保持常规字重。
              className={[usageStatusToneClass(part.tone), part.tone ? "font-semibold" : ""]
                .filter(Boolean)
                .join(" ")}
            >
              {part.text}
            </span>
          ))}
        </p>
      ) : null}
      {noteParts ? (
        <p className="mt-1 border-t border-border pt-1.5 text-ui-caption leading-relaxed text-foreground-subtle">
          {noteParts.map((part, index) => (
            <span key={`${index}-${part.text}`} className={usageStatusToneClass(part.tone)}>
              {part.text}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
