import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** 常用档位与文案一一对应；服务端区间之外的档位不会出现在候选里。 */
const KNOWN_TTL_LABEL_IDS: Readonly<Record<number, string>> = {
  [HOUR_MS]: "conversationShare.expiry.oneHour",
  [DAY_MS]: "conversationShare.expiry.oneDay",
  [7 * DAY_MS]: "conversationShare.expiry.sevenDays",
  [30 * DAY_MS]: "conversationShare.expiry.thirtyDays",
};

export interface ConversationShareExpiryPickerProps {
  /** 显式选择的有效期；undefined = 用服务端默认。 */
  ttlMs?: number;
  /** 服务端默认有效期（毫秒）。 */
  defaultTtlMs: number;
  /** 可选档位（毫秒），由预检结果按 capabilities 区间给出。 */
  options: readonly number[];
  onChange: (ttlMs: number) => void;
  disabled?: boolean;
}

/**
 * 发布有效期选择（Q7）。
 *
 * 只呈现服务端给出的档位：不自己发明区间，也不在客户端夹取——
 * 越界值由服务端拒绝，避免「选了 30 天却存成 7 天」的静默降级。
 */
export function ConversationShareExpiryPicker({
  ttlMs,
  defaultTtlMs,
  options,
  onChange,
  disabled = false,
}: ConversationShareExpiryPickerProps) {
  const { intl } = useQuinIntl();
  const selected = ttlMs ?? defaultTtlMs;
  const label = intl.formatMessage({ id: "conversationShare.expiry.label" });
  return (
    <div className="grid gap-1" data-testid="conversation-share-expiry-picker">
      <span className="text-ui-base text-foreground-subtle">{label}</span>
      <Select
        value={String(selected)}
        onValueChange={(value) => onChange(Number(value))}
        disabled={disabled}
      >
        <SelectTrigger size="lg" className="w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent data-conversation-share-keep-open="expiry">
          {options.map((option) => (
            <SelectItem
              key={option}
              value={String(option)}
              data-conversation-share-expiry={option}
            >
              {describeTtl(intl, option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function describeTtl(
  intl: ReturnType<typeof useQuinIntl>["intl"],
  ttlMs: number,
): string {
  const knownId = KNOWN_TTL_LABEL_IDS[ttlMs];
  if (knownId) return intl.formatMessage({ id: knownId });
  // 未知档位按「天」兜底：服务端后续新增档位时仍能显示，不会退化成裸毫秒数。
  return intl.formatMessage(
    { id: "conversationShare.expiry.genericDays" },
    { count: Math.max(1, Math.round(ttlMs / DAY_MS)) },
  );
}
