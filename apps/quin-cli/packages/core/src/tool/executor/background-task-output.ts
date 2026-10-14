export interface BackgroundTaskOutputMetadata {
  childSessionId?: string;
  outputBytes?: number;
  outputFile?: string;
  outputTail?: string;
  outputTruncated?: boolean;
  stderrBytes?: number;
  stderrFile?: string;
  stderrTail?: string;
  stdoutBytes?: number;
  stdoutFile?: string;
  stdoutTail?: string;
}

export function backgroundTaskOutputMetadata(
  snapshot: object | undefined,
  launchOutput?: Record<string, unknown>,
): BackgroundTaskOutputMetadata {
  const result = recordProperty(snapshot, "result");
  // 后台 Agent 的 child session 身份若只留在 Agent output / runtime
  // snapshot，BackgroundTask* 事件就不会带出，V4 Running 行因此无法打开右侧详情。
  const childSessionId =
    stringProperty(snapshot, "childSessionId") ?? stringProperty(launchOutput, "childSessionId");
  const stdout = recordProperty(result, "stdout");
  const stderr = recordProperty(result, "stderr");
  const stdoutFile =
    stringProperty(snapshot, "stdoutPersistedOutputPath") ??
    stringProperty(stdout, "artifactPath") ??
    stringProperty(launchOutput, "stdoutPersistedOutputPath");
  const stderrFile =
    stringProperty(snapshot, "stderrPersistedOutputPath") ??
    stringProperty(stderr, "artifactPath") ??
    stringProperty(launchOutput, "stderrPersistedOutputPath");
  const outputFile =
    stringProperty(snapshot, "outputPath") ??
    stringProperty(snapshot, "outputFile") ??
    stringProperty(snapshot, "persistedOutputPath") ??
    stringProperty(snapshot, "rawOutputPath") ??
    stringProperty(launchOutput, "persistedOutputPath") ??
    stringProperty(launchOutput, "rawOutputPath") ??
    stringProperty(launchOutput, "outputFile") ??
    stdoutFile ??
    stderrFile;
  const stdoutBytes =
    numberProperty(stdout, "bytes") ??
    numberProperty(snapshot, "stdoutBytes");
  const stderrBytes =
    numberProperty(stderr, "bytes") ??
    numberProperty(snapshot, "stderrBytes");
  const stdoutTail =
    stringProperty(stdout, "text") ||
    stringProperty(snapshot, "stdoutTail");
  const stderrTail =
    stringProperty(stderr, "text") ||
    stringProperty(snapshot, "stderrTail");
  const workflowOutput = recordProperty(snapshot, "output");
  const workflowTail = stringProperty(workflowOutput, "response");
  // 视频生成（FR-15.6）：它没有 stdout 可读，运行期那一行进度就是"当前输出"——
  // 面板的运行行与刷新事件都读 outputTail，所以这里把它排在同一列的末位。
  // 其余快照没有 `progress` 字段，取值与加它之前逐字相同。
  const progressTail = stringProperty(snapshot, "progress");
  const outputBytes =
    stdoutBytes === undefined && stderrBytes === undefined
      ? undefined
      : (stdoutBytes ?? 0) + (stderrBytes ?? 0);
  const outputTruncated =
    result === undefined
      ? undefined
      : booleanProperty(stdout, "truncated") === true ||
        booleanProperty(stderr, "truncated") === true ||
        booleanProperty(stdout, "artifactTruncated") === true ||
        booleanProperty(stderr, "artifactTruncated") === true;

  return {
    childSessionId,
    outputBytes,
    outputFile,
    outputTail: stdoutTail ?? stderrTail ?? workflowTail ?? progressTail,
    outputTruncated,
    stderrBytes,
    stderrFile,
    stderrTail,
    stdoutBytes,
    stdoutFile,
    stdoutTail,
  };
}

function recordProperty(
  record: object | undefined,
  key: string,
): Record<string, unknown> | undefined {
  if (!record || !(key in record)) return undefined;
  const value = (record as Record<string, unknown>)[key];
  return isRecord(value) ? value : undefined;
}

function stringProperty(record: object | undefined, key: string): string | undefined {
  if (!record || !(key in record)) return undefined;
  const value = (record as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

function numberProperty(record: object | undefined, key: string): number | undefined {
  if (!record || !(key in record)) return undefined;
  const value = (record as Record<string, unknown>)[key];
  return typeof value === "number" ? value : undefined;
}

function booleanProperty(record: object | undefined, key: string): boolean | undefined {
  if (!record || !(key in record)) return undefined;
  const value = (record as Record<string, unknown>)[key];
  return typeof value === "boolean" ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
