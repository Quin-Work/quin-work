import { CoreErrorType, createCoreError } from "../deps.js";
import { isPlainRecord } from "./data.js";

interface ProviderBusinessMetadataFailure {
  message: string;
  providerCode?: string;
  responseBodySummary?: Record<string, unknown>;
}

/**
 * adapters 的 `ProviderBusinessError` 把外层 `code` 固定成这个包装码，真实上游码放在 `providerCode`。
 * 口径与 `adapters/src/model/model-execution.ts` 的 `toProviderCode` 一致。
 */
const PROVIDER_BUSINESS_ERROR_WRAPPER_CODE = "PROVIDER_BUSINESS_ERROR";

/**
 * 是否是显式声明的 provider 业务错误。
 * 上游可能只给 `provider_success_false` 而不带业务码，此时只能靠这个标记判定，
 * 否则会退化成「模型返回空」并被重试。
 */
function isExplicitProviderBusinessError(record: Record<string, unknown>): boolean {
  return record.isProviderBusinessError === true || record.name === "ProviderBusinessError";
}

export function findProviderBusinessFailureInMetadata(
  providerMetadata: Record<string, unknown> | undefined,
): ProviderBusinessMetadataFailure | undefined {
  if (!providerMetadata) {
    return undefined;
  }

  const queue: unknown[] = [providerMetadata];
  const seen = new WeakSet<object>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || typeof current !== "object") {
      continue;
    }
    if (seen.has(current)) {
      continue;
    }
    seen.add(current);

    if (Array.isArray(current)) {
      for (const item of current) {
        queue.push(item);
      }
      continue;
    }

    const record = current as Record<string, unknown>;
    const providerCode = readProviderBusinessCode(record);
    const providerMessage = readProviderBusinessMessage(record);
    const failedBySuccess = record.success === false;
    const failedByCode = isNonZeroProviderBusinessCode(providerCode);

    if (failedBySuccess || failedByCode || isExplicitProviderBusinessError(record)) {
      return {
        message: providerMessage ?? "Provider returned a business error.",
        providerCode,
        responseBodySummary: summarizeProviderBusinessMetadataBody(record),
      };
    }

    for (const nested of Object.values(record)) {
      if (nested && typeof nested === "object") {
        queue.push(nested);
      }
    }
  }

  return undefined;
}

export function createCoreErrorFromProviderBusinessLike(
  error: unknown,
): ReturnType<typeof createCoreError> | undefined {
  const failure = readProviderBusinessFailureFromUnknown(error);
  if (!failure) {
    return undefined;
  }

  return createCoreError(CoreErrorType.ModelError, failure.message, {
    context: {
      ...(failure.providerCode ? { providerCode: failure.providerCode } : {}),
      ...(failure.responseBodySummary
        ? { responseBodySummary: failure.responseBodySummary }
        : {}),
    },
    recoverable: true,
    retryable: false,
  });
}

function readProviderBusinessFailureFromUnknown(
  error: unknown,
): ProviderBusinessMetadataFailure | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  const record = error as Record<string, unknown>;
  if (record.isProviderBusinessError === true || record.name === "ProviderBusinessError") {
    return readProviderBusinessFailureFromRecord(record);
  }

  const context = isPlainRecord(record.context) ? record.context : undefined;
  if (context) {
    const contextFailure = readProviderBusinessFailureFromRecord({
      ...context,
      msg: context.msg ?? context.providerMessage ?? record.message,
      message: context.message ?? record.message,
      code: context.providerCode ?? context.code,
    });
    if (contextFailure) {
      return contextFailure;
    }
  }

  return readProviderBusinessFailureFromRecord(record);
}

function readProviderBusinessFailureFromRecord(
  record: Record<string, unknown>,
): ProviderBusinessMetadataFailure | undefined {
  const providerCode = readProviderBusinessCode(record);
  const providerMessage = readProviderBusinessMessage(record);
  const failedBySuccess = record.success === false;
  const failedByCode = isNonZeroProviderBusinessCode(providerCode);

  if (!failedBySuccess && !failedByCode && !isExplicitProviderBusinessError(record)) {
    return undefined;
  }

  return {
    message: providerMessage ?? "Provider returned a business error.",
    providerCode,
    responseBodySummary: summarizeProviderBusinessMetadataBody(record),
  };
}

function readProviderBusinessCode(record: Record<string, unknown>): string | undefined {
  const errorRecord = isPlainRecord(record.error) ? record.error : undefined;
  const contextRecord = isPlainRecord(record.context) ? record.context : undefined;
  return (
    normalizeProviderBusinessCode(record.code) ??
    normalizeProviderBusinessCode(record.providerCode) ??
    normalizeProviderBusinessCode(record.error_code) ??
    normalizeProviderBusinessCode(errorRecord?.code) ??
    normalizeProviderBusinessCode(errorRecord?.providerCode) ??
    normalizeProviderBusinessCode(errorRecord?.error_code) ??
    normalizeProviderBusinessCode(contextRecord?.providerCode) ??
    normalizeProviderBusinessCode(contextRecord?.code)
  );
}

function readProviderBusinessMessage(record: Record<string, unknown>): string | undefined {
  const errorRecord = isPlainRecord(record.error) ? record.error : undefined;
  const contextRecord = isPlainRecord(record.context) ? record.context : undefined;
  return (
    normalizeProviderBusinessMessage(record.msg) ??
    normalizeProviderBusinessMessage(record.providerMessage) ??
    normalizeProviderBusinessMessage(record.message) ??
    normalizeProviderBusinessMessage(errorRecord?.msg) ??
    normalizeProviderBusinessMessage(errorRecord?.providerMessage) ??
    normalizeProviderBusinessMessage(errorRecord?.message) ??
    normalizeProviderBusinessMessage(contextRecord?.providerMessage) ??
    normalizeProviderBusinessMessage(contextRecord?.msg) ??
    normalizeProviderBusinessMessage(contextRecord?.message)
  );
}

function summarizeProviderBusinessMetadataBody(
  record: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const summary: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined) {
      continue;
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      summary[key] = value;
      continue;
    }
    if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
      summary[key] = value;
    }
  }

  return Object.keys(summary).length > 0 ? summary : undefined;
}

function normalizeProviderBusinessCode(value: unknown): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  if (normalized.length === 0) {
    return undefined;
  }

  // 包装码必须让位给真实上游码：core 读取顺序是 code → providerCode，而 adapters 的
  // ProviderBusinessError 外层 code 恒为包装码。不过滤时 `{code:"PROVIDER_BUSINESS_ERROR",
  // providerCode:1005}` 会返回包装码，UI 就匹配不到 1005/3007/3010，恢复动作（登录、刷新配额、
  // 切模型、升级）会静默退化成通用错误横幅。
  return normalized.toUpperCase() === PROVIDER_BUSINESS_ERROR_WRAPPER_CODE ? undefined : normalized;
}

function normalizeProviderBusinessMessage(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

function isNonZeroProviderBusinessCode(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric !== 0 : true;
}
