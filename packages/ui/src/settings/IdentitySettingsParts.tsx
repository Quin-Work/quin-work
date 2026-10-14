import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Textarea } from "@/components/ui/textarea.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  TID_SETTINGS_IDENTITY_ADDRESS_STYLE,
  TID_SETTINGS_IDENTITY_ASSISTANT_NAME,
  TID_SETTINGS_IDENTITY_EXPORT,
  TID_SETTINGS_IDENTITY_IMPORT,
  TID_SETTINGS_IDENTITY_OPEN_DIRECTORY,
  TID_SETTINGS_IDENTITY_RELATIONSHIP,
  TID_SETTINGS_IDENTITY_SAVE,
  TID_SETTINGS_IDENTITY_SOUL_NAME,
  TID_SETTINGS_IDENTITY_SOUL_PROMPT,
  TID_SETTINGS_IDENTITY_USER_ADDRESS,
} from "@luan/shared";
import { SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  SETTINGS_SELECT_NONE,
  fromSettingsSelectValue,
  toSettingsSelectValue,
} from "@/settings/settingsSelectValue.js";
import type { BehaviorVisibility, IdentityDraft } from "@/settings/identityEditing.js";

/**
 * 「称呼与身份」的呈现块（PRD-Luan-Work.md FR-19.8）。
 *
 * 这里不碰服务、不持有状态：读哪个文件、什么时候写、写失败怎么提示，
 * 都是容器的职责（与记忆详情的拆法一致）。
 */

const RELATIONSHIP_OPTIONS = ["colleague", "partner", "mentor", "lead", "client"] as const;
const ADDRESS_STYLE_OPTIONS = ["formal", "casual", "brief"] as const;

export function IdentityFormRows({
  disabled,
  draft,
  onChange,
}: {
  disabled: boolean;
  draft: IdentityDraft;
  onChange: (next: Partial<IdentityDraft>) => void;
}) {
  const { intl } = useLuanIntl();

  return (
    <>
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.assistantName" })}
        description={intl.formatMessage({ id: "settings.identity.assistantNameHint" })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.identity.assistantName" })}
            className="w-[260px]"
            data-testid={TID_SETTINGS_IDENTITY_ASSISTANT_NAME}
            disabled={disabled}
            placeholder={intl.formatMessage({ id: "settings.identity.assistantNamePlaceholder" })}
            size="lg"
            value={draft.assistantName}
            onChange={(event) => onChange({ assistantName: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.userAddress" })}
        description={intl.formatMessage({ id: "settings.identity.userAddressHint" })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.identity.userAddress" })}
            className="w-[260px]"
            data-testid={TID_SETTINGS_IDENTITY_USER_ADDRESS}
            disabled={disabled}
            placeholder={intl.formatMessage({ id: "settings.identity.userAddressPlaceholder" })}
            size="lg"
            value={draft.userAddress}
            onChange={(event) => onChange({ userAddress: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.relationship" })}
        description={intl.formatMessage({ id: "settings.identity.relationshipHint" })}
        control={
          <Select
            disabled={disabled}
            value={toSettingsSelectValue(draft.relationship)}
            onValueChange={(value) =>
              onChange({
                relationship: fromSettingsSelectValue(value) as IdentityDraft["relationship"],
              })
            }
          >
            <SelectTrigger
              aria-label={intl.formatMessage({ id: "settings.identity.relationship" })}
              className="w-full justify-between"
              data-testid={TID_SETTINGS_IDENTITY_RELATIONSHIP}
              size="lg"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value={SETTINGS_SELECT_NONE}>
                {intl.formatMessage({ id: "settings.identity.relationshipNone" })}
              </SelectItem>
              {RELATIONSHIP_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {intl.formatMessage({ id: `settings.identity.relationship.${option}` })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.addressStyle" })}
        description={intl.formatMessage({ id: "settings.identity.addressStyleHint" })}
        control={
          <Select
            disabled={disabled}
            value={toSettingsSelectValue(draft.addressStyle)}
            onValueChange={(value) =>
              onChange({
                addressStyle: fromSettingsSelectValue(value) as IdentityDraft["addressStyle"],
              })
            }
          >
            <SelectTrigger
              aria-label={intl.formatMessage({ id: "settings.identity.addressStyle" })}
              className="w-full justify-between"
              data-testid={TID_SETTINGS_IDENTITY_ADDRESS_STYLE}
              size="lg"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value={SETTINGS_SELECT_NONE}>
                {intl.formatMessage({ id: "settings.identity.addressStyleNone" })}
              </SelectItem>
              {ADDRESS_STYLE_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {intl.formatMessage({ id: `settings.identity.addressStyle.${option}` })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.soulName" })}
        description={intl.formatMessage({ id: "settings.identity.soulNameHint" })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.identity.soulName" })}
            className="w-[260px]"
            data-testid={TID_SETTINGS_IDENTITY_SOUL_NAME}
            disabled={disabled}
            placeholder={intl.formatMessage({ id: "settings.identity.soulNamePlaceholder" })}
            size="lg"
            value={draft.soulName}
            onChange={(event) => onChange({ soulName: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.identity.soulPrompt" })}
        description={intl.formatMessage({ id: "settings.identity.soulPromptHint" })}
        detail={
          <Textarea
            aria-label={intl.formatMessage({ id: "settings.identity.soulPrompt" })}
            className="min-h-28 w-full"
            data-testid={TID_SETTINGS_IDENTITY_SOUL_PROMPT}
            disabled={disabled}
            placeholder={intl.formatMessage({ id: "settings.identity.soulPromptPlaceholder" })}
            value={draft.soulPrompt}
            onChange={(event) => onChange({ soulPrompt: event.target.value })}
          />
        }
        control={
          <span className="text-ui-sm text-foreground-subtle">{`${draft.soulPrompt.length}`}</span>
        }
      />
    </>
  );
}

export function IdentityBehaviorVisibility({ visibility }: { visibility: BehaviorVisibility }) {
  const { intl } = useLuanIntl();
  const hasAnything =
    visibility.effective.length > 0 ||
    visibility.clamped.length > 0 ||
    visibility.dropped.length > 0;

  if (!hasAnything) {
    return (
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.identity.behavior.empty" })}
      </p>
    );
  }

  return (
    <div className="space-y-3" data-testid="settings-identity-behavior">
      {visibility.effective.length > 0 ? (
        <ul className="space-y-1">
          {visibility.effective.map((entry) => (
            <li key={entry.knob} className="flex flex-wrap items-baseline gap-2 text-ui-sm">
              <span className="text-foreground-subtle">
                {intl.formatMessage({ id: `settings.identity.behavior.knob.${entry.knob}` })}
              </span>
              <code className="rounded bg-surface px-1.5 py-0.5 text-foreground">
                {entry.value}
              </code>
            </li>
          ))}
        </ul>
      ) : null}

      {visibility.clamped.length > 0 ? (
        <div className="space-y-1">
          <div className="text-ui-sm font-medium text-foreground-subtle">
            {intl.formatMessage({ id: "settings.identity.behavior.clampedTitle" })}
          </div>
          <ul className="space-y-1">
            {visibility.clamped.map((entry) => (
              <li key={`${entry.knob}-${entry.from}`} className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage(
                  { id: "settings.identity.behavior.clampedItem" },
                  {
                    from: entry.from,
                    knob: intl.formatMessage({
                      id: `settings.identity.behavior.knob.${entry.knob}`,
                    }),
                    to: entry.to,
                  },
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {visibility.dropped.length > 0 ? (
        <div className="space-y-1">
          <div className="text-ui-sm font-medium text-foreground-subtle">
            {intl.formatMessage({ id: "settings.identity.behavior.droppedTitle" })}
          </div>
          <ul className="space-y-1">
            {visibility.dropped.map((entry) => (
              <li
                key={`${entry.knob}-${entry.reason}`}
                className="text-ui-sm text-foreground-subtle"
              >
                <span className="me-1 rounded bg-surface px-1.5 py-0.5 text-ui-xs">
                  {intl.formatMessage({
                    id: `settings.identity.behavior.droppedReason.${entry.reason}`,
                  })}
                </span>
                {entry.detail}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function IdentityScanWarnings({
  hits,
}: {
  hits: readonly {
    readonly excerpt: string;
    readonly id: string;
    readonly label: string;
    readonly line: number;
    readonly source: string;
  }[];
}) {
  const { intl } = useLuanIntl();
  if (hits.length === 0) return null;

  return (
    <div className="space-y-1" data-testid="settings-identity-scan">
      <div className="text-ui-sm font-medium text-foreground-subtle">
        {intl.formatMessage({ id: "settings.identity.scan.title" })}
      </div>
      <ul className="space-y-1">
        {hits.map((hit) => (
          <li
            key={`${hit.source}-${hit.id}-${hit.line}`}
            className="text-ui-sm text-foreground-subtle"
          >
            {intl.formatMessage(
              { id: "settings.identity.scan.item" },
              { excerpt: hit.excerpt, label: hit.label, line: hit.line, source: hit.source },
            )}
          </li>
        ))}
      </ul>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.identity.scan.hint" })}
      </p>
    </div>
  );
}

export function IdentityFileActions({
  directory,
  disabled,
  onExport,
  onImport,
  onOpenDirectory,
}: {
  directory: string;
  disabled: boolean;
  onExport: () => void;
  onImport: () => void;
  onOpenDirectory: () => void;
}) {
  const { intl } = useLuanIntl();

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-md bg-surface px-2 py-1 text-ui-sm">
        {directory}
      </code>
      <Button
        data-testid={TID_SETTINGS_IDENTITY_OPEN_DIRECTORY}
        disabled={disabled}
        size="sm"
        type="button"
        variant="ghost"
        onClick={onOpenDirectory}
      >
        {intl.formatMessage({ id: "settings.identity.openDirectory" })}
      </Button>
      <Button
        data-testid={TID_SETTINGS_IDENTITY_EXPORT}
        disabled={disabled}
        size="sm"
        type="button"
        variant="ghost"
        onClick={onExport}
      >
        {intl.formatMessage({ id: "settings.identity.export" })}
      </Button>
      <Button
        data-testid={TID_SETTINGS_IDENTITY_IMPORT}
        disabled={disabled}
        size="sm"
        type="button"
        variant="ghost"
        onClick={onImport}
      >
        {intl.formatMessage({ id: "settings.identity.import" })}
      </Button>
    </div>
  );
}

export function IdentitySaveRow({
  dirty,
  onReload,
  onSave,
  saving,
  status,
}: {
  dirty: boolean;
  onReload: () => void;
  onSave: () => void;
  saving: boolean;
  status: "idle" | "saved" | "error";
}) {
  const { intl } = useLuanIntl();

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {status === "saved" && !dirty ? (
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.identity.saved" })}
        </span>
      ) : null}
      {dirty ? (
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.identity.dirtyHint" })}
        </span>
      ) : null}
      <Button
        data-testid={TID_SETTINGS_IDENTITY_SAVE}
        disabled={!dirty || saving}
        size="sm"
        type="button"
        onClick={onSave}
      >
        {saving
          ? intl.formatMessage({ id: "settings.identity.saving" })
          : intl.formatMessage({ id: "settings.identity.save" })}
      </Button>
      <Button size="sm" type="button" variant="ghost" onClick={onReload}>
        {intl.formatMessage({ id: "settings.identity.reload" })}
      </Button>
    </div>
  );
}
