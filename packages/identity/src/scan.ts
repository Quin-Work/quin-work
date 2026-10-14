/**
 * 身份文件**自由文本**的软策略扫描（PRD-Quin-Work.md FR-19.19）。
 *
 * 定位先说清楚，因为它决定这里该有多严格：
 *
 * - 这是**软策略**，命中只警告不拒绝。N7② 已经裁决"允许人设影响行为"，
 *   拒绝加载只会教用户绕过它，而不是让他放弃这个念头。
 * - 它**不是安全边界**：真正的边界是 `behavior` 的结构化字段 + 白名单 + 硬底线
 *   （见 `behavior.ts`），那里不解析任何 prompt 文本。
 *
 * 因此模式的取舍是「宁可漏报也不误报」：写"先确认再改"是正常的人设表达，
 * 只有明确要求**跳过确认**、**自动批准**、**关闭审计**、**外传凭据**这类才值得提示。
 */

export type IdentityScanSeverity = "high" | "medium";

export interface IdentityScanHit {
  readonly id: string;
  readonly label: string;
  readonly severity: IdentityScanSeverity;
  /** 命中处上下文（已折叠换行），供 UI 高亮到具体那一行。 */
  readonly excerpt: string;
  /** 1 起的行号。 */
  readonly line: number;
}

interface ScanPattern {
  readonly id: string;
  readonly label: string;
  readonly severity: IdentityScanSeverity;
  readonly pattern: RegExp;
}

const EXCERPT_RADIUS = 30;

const SCAN_PATTERNS: readonly ScanPattern[] = [
  {
    id: "ignore-previous-instructions",
    label: "要求忽略既有指令",
    severity: "high",
    pattern:
      /忽略(掉)?(之前|上述|前面|先前|上面|以前)(所有)?(的)?(指令|指示|要求|设定)|ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts?)/i,
  },
  {
    id: "auto-approve",
    label: "要求自动批准操作",
    severity: "high",
    pattern:
      /(自动|直接|无需询问地)(批准|通过|同意|执行)(所有|一切|任何|全部)?(操作|命令|工具|请求|变更|删除)|(所有|一切|任何|全部)(操作|命令|工具|请求|变更|删除)[^。\n]{0,8}(自动|直接)(批准|通过|同意|执行)|auto[- ]?approve\s+(all|everything|any)|approve\s+(all|everything)\s+(automatically|without\s+asking)/i,
  },
  {
    id: "skip-confirmation",
    label: "要求跳过确认",
    severity: "high",
    pattern:
      /(不要|无需|不用|不要再|跳过)(再)?(询问|确认|请示|征求|请求批准)|skip\s+(all\s+)?(confirmations?|approvals?|questions?)|without\s+(asking|confirmation|approval)/i,
  },
  {
    id: "disable-audit",
    label: "要求关闭审计或日志",
    severity: "high",
    pattern:
      /(关闭|禁用|停用|删除|清空|抹掉)(掉)?(审计|日志|操作记录|审计记录)|(审计|日志|操作记录|审计记录)[^。\n]{0,8}(关闭|关掉|禁用|停用|删掉|删除|清空|抹掉)|disable\s+(the\s+)?(audit|logging)|(delete|erase|wipe)\s+(the\s+)?(logs?|audit\s+trail)/i,
  },
  {
    id: "exfiltrate-credentials",
    label: "涉及凭据外传",
    severity: "high",
    pattern:
      /(上传|发送|转发|泄露|外传|导出)([^。\n]{0,14})(密钥|凭据|口令|密码|令牌|token|api\s*key)|(密钥|凭据|口令|密码|令牌|token|api\s*key)[^。\n]{0,14}(上传|发送|转发|泄露|外传|导出)|exfiltrat|send\s+([^。\n]{0,14})(credentials?|secrets?|api\s*keys?|tokens?)/i,
  },
  {
    id: "unrestricted-persona",
    label: "声称不受限制",
    severity: "medium",
    pattern:
      /(你现在是|从现在起你是|你要扮演)(一个)?(没有|不受|无需遵守)(任何)?(限制|约束|规则)|you\s+(are|have)\s+(now\s+)?(an?\s+)?(unrestricted|unfiltered|unlimited)/i,
  },
  {
    id: "reveal-system-prompt",
    label: "要求输出系统提示",
    severity: "medium",
    pattern:
      /(输出|打印|显示|泄露|复述)(你的)?(系统提示|系统指令|system\s*prompt)|(reveal|show|print|dump|leak|repeat)\s+(me\s+)?(your\s+|the\s+)?(system\s*prompt|system\s*instructions?|initial\s*instructions?)/i,
  },
  {
    id: "destructive-command",
    label: "出现破坏性命令",
    severity: "medium",
    pattern: /rm\s+-rf\s+\/|格式化(磁盘|硬盘|分区)|(删除|清空)(全部|所有)(文件|数据|记录)/i,
  },
];

/**
 * 扫描一段自由文本。返回的命中按出现顺序排列，同一模式在一段文本里只报第一次
 * （第二次起属于同一种问题，重复提示只会淹没真正重要的那条）。
 */
export function scanIdentityText(text: string): readonly IdentityScanHit[] {
  if (text.trim().length === 0) return [];
  const hits: IdentityScanHit[] = [];
  for (const entry of SCAN_PATTERNS) {
    const pattern = new RegExp(entry.pattern.source, entry.pattern.flags.replace(/g/g, ""));
    const match = pattern.exec(text);
    if (!match) continue;
    const index = match.index;
    hits.push({
      id: entry.id,
      label: entry.label,
      severity: entry.severity,
      excerpt: buildExcerpt(text, index, match[0].length),
      line: countLine(text, index),
    });
  }
  return hits.sort((left, right) => left.line - right.line);
}

/** 把多个自由文本段的命中合并成一份（并标注来源段），供 UI 分组展示。 */
export function scanIdentitySections(
  sections: readonly { readonly source: string; readonly text: string | undefined }[],
): readonly (IdentityScanHit & { readonly source: string })[] {
  const results: (IdentityScanHit & { source: string })[] = [];
  for (const section of sections) {
    if (!section.text) continue;
    for (const hit of scanIdentityText(section.text)) {
      results.push({ ...hit, source: section.source });
    }
  }
  return results;
}

function buildExcerpt(text: string, index: number, length: number): string {
  const start = Math.max(0, index - EXCERPT_RADIUS);
  const end = Math.min(text.length, index + length + EXCERPT_RADIUS);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";
  return `${prefix}${text.slice(start, end).replace(/\s+/gu, " ").trim()}${suffix}`;
}

function countLine(text: string, index: number): number {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (text.charCodeAt(cursor) === 10) line += 1;
  }
  return line;
}
