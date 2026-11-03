import type { UsageBalanceAdapterMeta, UsageCredentialField } from "@quin/shared";
import { findUsageBalanceAdapterMeta } from "@quin/shared";
import type { ICredentialService } from "../credential/credential.js";

/**
 * 额度查询凭据存储。
 *
 * 值全部经 `ICredentialService`（AES-256-GCM）落 `credentials.json`，
 * 键名固定为 `usage-query:<providerId>:<field>`。
 * 只读写本应用自己的凭据：不读环境变量、不读其他应用凭据。
 */

/**
 * 已解析的凭据目标：providerId 与适配器元数据来自**同一次**
 * `findUsageBalanceAdapterMeta` 解析，save / has / clear 共用同一结果。
 */
export interface UsageQueryCredentialTarget {
  providerId: string;
  /** 命中结果；null 表示未登记或不支持额度查询。 */
  meta: UsageBalanceAdapterMeta | null;
}

export interface UsageQueryCredentialStore {
  /** 保存单个字段；空值等价于删除。字段必须属于该适配器声明的 credentialFields。 */
  save(
    target: UsageQueryCredentialTarget,
    field: UsageCredentialField,
    value: string,
  ): Promise<void>;
  load(providerId: string, field: UsageCredentialField): Promise<string | null>;
  /**
   * 该 provider 在本存储里是否已有**全部**专用凭据。
   * 仅表示本存储里是否已有专用凭据，不含复用推理 key（reuse-api-key）的情形。
   */
  has(target: UsageQueryCredentialTarget): Promise<boolean>;
  /** 删除该 provider 的全部额度查询凭据（遍历字段全集，避免字段变更后的残留）。 */
  clear(target: UsageQueryCredentialTarget): Promise<void>;
}

/** 凭据键名前缀，避免与 Provider API Key / 账号凭据等既有键空间冲突。 */
const KEY_PREFIX = "usage-query";

/**
 * 凭据字段全集。
 * clear 按全集删除：字段声明变更后，旧版本写入的键也能被清干净。
 */
const ALL_USAGE_CREDENTIAL_FIELDS: readonly UsageCredentialField[] = [
  "apiKey",
  "accessKeyId",
  "secretAccessKey",
  "cookie",
  "userId",
  "serviceToken",
];

/** 组装凭据键名：`usage-query:<providerId>:<field>`。 */
export function usageQueryCredentialKey(
  providerId: string,
  field: UsageCredentialField,
): string {
  return `${KEY_PREFIX}:${requireProviderId(providerId)}:${field}`;
}

/**
 * 该适配器需要用户填写的凭据字段。
 * `dedicated` 适配器若未显式声明，默认需要一个 API Key；
 * `reuse-api-key` / `account-oauth` 的凭据来自 Provider/账号链路，不在此存储。
 */
export function usageQueryCredentialFields(
  meta: UsageBalanceAdapterMeta | null,
): readonly UsageCredentialField[] {
  if (!meta) return [];
  if (meta.credentialFields && meta.credentialFields.length > 0) return meta.credentialFields;
  return meta.credential === "dedicated" ? ["apiKey"] : [];
}

/** 解析凭据目标：自定义 provider 依赖 templateId 命中内置模板。 */
export function resolveUsageQueryCredentialTarget(input: {
  providerId: string;
  templateId?: string;
}): UsageQueryCredentialTarget {
  return {
    providerId: input.providerId,
    meta: findUsageBalanceAdapterMeta({
      providerId: input.providerId,
      templateId: input.templateId,
    }),
  };
}

export function createUsageQueryCredentialStore(
  credentials: ICredentialService,
): UsageQueryCredentialStore {
  async function loadValue(
    providerId: string,
    field: UsageCredentialField,
  ): Promise<string | null> {
    const value = await credentials.load(usageQueryCredentialKey(providerId, field));
    return value && value.length > 0 ? value : null;
  }

  return {
    async save(target, field, value) {
      const providerId = requireProviderId(target.providerId);
      // 只允许写适配器声明过的字段，避免拼错字段名留下无人读取的孤儿键。
      assertCredentialFieldSupported(providerId, target.meta, field);
      const key = usageQueryCredentialKey(providerId, field);
      const normalized = value.trim();
      // 空值语义是「清除」：存空串会让 has 判定与 UI 状态产生歧义。
      if (!normalized) {
        await credentials.delete(key);
        return;
      }
      await credentials.save(key, normalized);
    },

    async load(providerId, field) {
      return loadValue(providerId, field);
    },

    async has(target) {
      const providerId = requireProviderId(target.providerId);
      const fields = usageQueryCredentialFields(target.meta);
      // 未登记 / 复用推理 key 的适配器没有本存储内的凭据，恒为 false。
      if (fields.length === 0) return false;
      // 多字段适配器（如小米 MiMo）必须全部字段齐备才算已配置。
      for (const field of fields) {
        if (!(await loadValue(providerId, field))) return false;
      }
      return true;
    },

    async clear(target) {
      const providerId = requireProviderId(target.providerId);
      // 六次 delete 很廉价；遍历全集而不是仅当前声明字段，避免历史残留。
      for (const field of ALL_USAGE_CREDENTIAL_FIELDS) {
        await credentials.delete(usageQueryCredentialKey(providerId, field));
      }
    },
  };
}

/** save 的字段白名单校验：不在适配器声明内的字段直接报错，不静默写入。 */
function assertCredentialFieldSupported(
  providerId: string,
  meta: UsageBalanceAdapterMeta | null,
  field: UsageCredentialField,
): void {
  if (!meta) {
    throw new Error(`Provider「${providerId}」不支持额度查询，不能保存凭据`);
  }
  const fields = usageQueryCredentialFields(meta);
  if (fields.length === 0) {
    throw new Error(`Provider「${providerId}」不支持额度查询凭据保存（复用推理 key）`);
  }
  if (!fields.includes(field)) {
    throw new Error(`字段「${field}」不属于 Provider「${providerId}」的额度查询凭据`);
  }
}

function requireProviderId(value: string): string {
  const providerId = value.trim();
  if (!providerId) throw new Error("额度查询凭据的 providerId 不能为空");
  return providerId;
}
