import type { ProjectMemoryFileSummary } from "@quin/services";
import {
  TID_SETTINGS_MEMORY_CONFIDENCE_ITEM,
  TID_SETTINGS_MEMORY_CONFIDENCE_SELECT,
  TID_SETTINGS_MEMORY_EXPIRES_AT_INPUT,
  TID_SETTINGS_MEMORY_INVALIDATED_SWITCH,
  testId,
} from "@quin/shared";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Separator } from "@/components/ui/separator.js";
import { Switch } from "@/components/ui/switch.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  formatMemoryExpiryDate,
  MEMORY_CONFIDENCE_LEVELS,
  memoryConfidenceFromLevel,
  memoryConfidenceToLevel,
  parseMemoryExpiryDateInput,
  type MemoryConfidenceLevel,
} from "@/settings/memoryEditing.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 记忆条目的生命周期字段（PRD-Quin-Work.md FR-18.M3）：失效标记、过期时间、置信度。
 *
 * 抽成独立组件的理由很实际：载体 `MemoryEntryDetail` 已经贴着行数上限，
 * 而这三行是**纯呈现 + 一次回调**——界面需要知道的一切都在 `file` 里，
 * 写盘、重载、刷新目录仍由详情容器负责。这样既压住了文件长度，
 * 也让「界面只有一条写入路径」这件事看起来就是真的。
 *
 * 三行的取值都必须能被写下的值读回来，换算规则在 `memoryEditing.ts`（含往返测试）。
 */

export type MemoryLifecyclePatch = {
  confidence?: number | null;
  expiresAt?: string | null;
  invalidated?: boolean;
};

export function MemoryEntryLifecycleRows({
  file,
  disabled,
  onApplyLifecycle,
}: {
  file: ProjectMemoryFileSummary;
  disabled?: boolean;
  onApplyLifecycle: (patch: MemoryLifecyclePatch) => void;
}) {
  const { intl } = useQuinIntl();

  return (
    <>
      <Separator />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.memory.editor.invalidated" })}
        description={intl.formatMessage({ id: "settings.memory.editor.invalidatedDescription" })}
        control={
          <Switch
            aria-label={intl.formatMessage({ id: "settings.memory.editor.invalidated" })}
            checked={file.invalidated === true}
            data-testid={TID_SETTINGS_MEMORY_INVALIDATED_SWITCH}
            disabled={disabled}
            onCheckedChange={(checked) => onApplyLifecycle({ invalidated: checked })}
          />
        }
      />
      <Separator />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.memory.editor.expiresAt" })}
        description={intl.formatMessage({ id: "settings.memory.editor.expiresAtDescription" })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.memory.editor.expiresAt" })}
            className="w-48"
            data-testid={TID_SETTINGS_MEMORY_EXPIRES_AT_INPUT}
            disabled={disabled}
            size="lg"
            type="date"
            value={formatMemoryExpiryDate(file.expiresAtMs)}
            onChange={(event) =>
              onApplyLifecycle({ expiresAt: parseMemoryExpiryDateInput(event.target.value) })
            }
          />
        }
      />
      <Separator />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.memory.editor.confidence" })}
        description={intl.formatMessage({ id: "settings.memory.editor.confidenceDescription" })}
        control={
          <Select
            value={memoryConfidenceToLevel(file.confidence)}
            onValueChange={(nextLevel) =>
              onApplyLifecycle({
                confidence: memoryConfidenceFromLevel(nextLevel as MemoryConfidenceLevel),
              })
            }
          >
            <SelectTrigger
              aria-label={intl.formatMessage({ id: "settings.memory.editor.confidence" })}
              className="w-48 justify-between"
              data-testid={TID_SETTINGS_MEMORY_CONFIDENCE_SELECT}
              disabled={disabled}
              size="lg"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              {MEMORY_CONFIDENCE_LEVELS.map((level) => (
                <SelectItem
                  key={level}
                  data-testid={testId(TID_SETTINGS_MEMORY_CONFIDENCE_ITEM, level)}
                  value={level}
                >
                  {intl.formatMessage({ id: `settings.memory.editor.confidence.${level}` })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
    </>
  );
}
