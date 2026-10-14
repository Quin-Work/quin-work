import { z } from "zod";

// 启动早期或协议故障时 stdout 尚不可用，进程诊断使用独立的 stderr 单行契约。
export const QUIN_PROCESS_DIAGNOSTIC_PREFIX = "[quin-process-exception] ";
export const QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS = 128;
export const QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS = 4_000;
export const QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS = 16_000;
export const QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS = 128 * 1024;
export const QUIN_AGENT_LIFECYCLE_LOG_MARKER = "[quin-agent-lifecycle-reported]";

const processErrorKindSchema = z.enum(["uncaughtException", "unhandledRejection"]);
export const quinProcessDiagnosticSchema = z
  .object({
    version: z.literal(1),
    errorId: z.uuid(),
    kind: processErrorKindSchema,
    origin: processErrorKindSchema,
    name: z.string().min(1).max(QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS),
    message: z.string().max(QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS),
    stack: z.string().max(QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS).optional(),
    occurredAt: z.number().int().nonnegative(),
  })
  .strict();
export type QuinProcessDiagnostic = z.infer<typeof quinProcessDiagnosticSchema>;

export function parseQuinProcessDiagnostic(line: string): QuinProcessDiagnostic | undefined {
  if (
    !line.startsWith(QUIN_PROCESS_DIAGNOSTIC_PREFIX) ||
    line.length > QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS
  ) {
    return undefined;
  }
  try {
    const result = quinProcessDiagnosticSchema.safeParse(
      JSON.parse(line.slice(QUIN_PROCESS_DIAGNOSTIC_PREFIX.length)),
    );
    return result.success ? result.data : undefined;
  } catch {
    // 诊断旁路不得因损坏帧中断业务协议或退出处理。
    return undefined;
  }
}
