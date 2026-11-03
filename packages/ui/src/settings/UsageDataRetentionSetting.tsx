import { useEffect, useState } from "react";
import { TID_SETTINGS_USAGE_RETENTION_SELECT } from "@quin/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { toast } from "@/components/ui/toast.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

/** 可选保留时长；`null` = 永久保留（默认，与升级前行为一致）。 */
export const USAGE_RETENTION_DAY_OPTIONS = [null, 30, 90, 180, 365] as const;
export type UsageRetentionDays = (typeof USAGE_RETENTION_DAY_OPTIONS)[number];

/** 把任意持久值收敛到受支持的选项；旧设置缺键、手工改成非法值时按永久保留。 */
export function normalizeUsageRetentionDays(value: number | null | undefined): UsageRetentionDays {
  return USAGE_RETENTION_DAY_OPTIONS.find((option) => option === value) ?? null;
}

/** Select 的字符串值：`null` 不能直接作为 Radix Select 的 value。 */
export function usageRetentionOptionValue(days: UsageRetentionDays): string {
  return days === null ? "forever" : String(days);
}

interface UsageDataRetentionSettingProps {
  value: number | null | undefined;
  onChange: (days: number | null) => Promise<void>;
  disabled?: boolean;
}

/**
 * 「用量数据保留天数」设置行。
 *
 * 放在通用设置的「数据存储路径」卡片里：它和旁边那一行回答的是同一类问题——
 * 本机磁盘上的数据怎么存、存多久。改动不需要立即清理历史数据，
 * Host spawn 下一次 Agent 时会通过 `QUIN_USAGE_RETENTION_DAYS` 下发新策略。
 */
export function UsageDataRetentionSetting({
  value,
  onChange,
  disabled = false,
}: UsageDataRetentionSettingProps) {
  const { intl } = useQuinIntl();
  // `null` 是合法选项（永久），所以 pending 用 `undefined` 表示「没有乐观值」。
  const [pending, setPending] = useState<UsageRetentionDays | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const settled = normalizeUsageRetentionDays(value);

  // 设置写盘后 store 会刷新；等持久值追上乐观值再清掉 pending，避免选择瞬间弹回旧值。
  useEffect(() => {
    if (pending !== undefined && settled === pending) setPending(undefined);
  }, [pending, settled]);

  const current = pending !== undefined ? pending : settled;
  const label = intl.formatMessage({ id: "settings.usageDataRetention" });

  const handleValueChange = async (rawValue: string) => {
    const next: UsageRetentionDays =
      rawValue === "forever" ? null : normalizeUsageRetentionDays(Number(rawValue));
    if (next === current) return;
    setPending(next);
    setSaving(true);
    try {
      await onChange(next);
    } catch (error) {
      logger.warn("[settings] 保存用量数据保留天数失败", { error: String(error) });
      toast(intl.formatMessage({ id: "settings.usageDataRetention.saveError" }));
      setPending(undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsRow
      label={label}
      description={intl.formatMessage({ id: "settings.usageDataRetentionDescription" })}
      controlLayout="wide"
      control={
        <Select
          value={usageRetentionOptionValue(current)}
          onValueChange={(next) => void handleValueChange(next)}
          disabled={disabled || saving}
        >
          <SelectTrigger
            size="lg"
            className="w-[260px] min-w-0 justify-between"
            aria-label={label}
            data-testid={TID_SETTINGS_USAGE_RETENTION_SELECT}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {USAGE_RETENTION_DAY_OPTIONS.map((days) => (
              <SelectItem key={usageRetentionOptionValue(days)} value={usageRetentionOptionValue(days)}>
                {intl.formatMessage({
                  id:
                    days === null
                      ? "settings.usageDataRetention.option.forever"
                      : `settings.usageDataRetention.option.${days}`,
                })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
