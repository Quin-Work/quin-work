import { useEffect, useState } from "react";
import { IdentitySettingsSection } from "@/settings/IdentitySettingsSection.js";
import { UserInstructionsSection } from "@/settings/UserInstructionsSection.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { PluginOutputStyleOption } from "@/hooks/usePluginOutputStyles.js";
import type { IServiceAccessor } from "@quin/services";

/**
 * 个性化（对齐 WorkBuddy）：回复风格 / 欢迎语 / 自定义指令 / 称呼与身份 / 人设 / 长期记忆。
 *
 * 称呼与身份沿用 IdentitySettingsSection（identityService 权威存储）；其余偏好是
 * 本机轻量配置（localStorage，`quin-personalization-prefs`），后续接入系统提示词组装。
 */

const STORAGE_KEY = "quin-personalization-prefs";

const REPLY_STYLES = [
  "default",
  "professional",
  "friendly",
  "blunt",
  "imaginative",
  "efficient",
  "sarcastic",
  "coaching",
] as const;

type ReplyStyle = (typeof REPLY_STYLES)[number];

interface PersonalizationPrefs {
  readonly replyStyle: ReplyStyle;
  readonly greeting: string;
  readonly customInstructions: string;
  readonly persona: string;
  readonly longTermMemory: string;
}

const DEFAULT_PREFS: PersonalizationPrefs = {
  replyStyle: "default",
  greeting: "",
  customInstructions: "",
  persona: "",
  longTermMemory: "",
};

function readPrefs(): PersonalizationPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<PersonalizationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: PersonalizationPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // 隐私模式下 localStorage 可能被禁：静默降级为会话内生效。
  }
}

const TEXT_LIMIT = 1500;

export function PersonalizationSection(input: {
  readonly identityService: IServiceAccessor["identityService"];
  readonly pluginOutputStyles: readonly PluginOutputStyleOption[];
  readonly settingsPersona?: { assistantName?: string; userName?: string } | undefined;
  readonly outputStyleRef: string | undefined;
  readonly onOutputStyleRefChange: (next: string | undefined) => Promise<void>;
  /** 用户级默认指令（~/.quin/AGENTS.md）的读写；缺省时不渲染编辑器。 */
  readonly settingService?: Parameters<typeof UserInstructionsSection>[0]["settingService"];
  /** 仅本地桌面可编辑用户指令：手机远控的服务集合可能归属远程 Source。 */
  readonly isDesktop?: boolean;
}) {
  const { intl } = useQuinIntl();
  const [prefs, setPrefs] = useState<PersonalizationPrefs>(() => readPrefs());

  useEffect(() => {
    writePrefs(prefs);
  }, [prefs]);

  const update = (patch: Partial<PersonalizationPrefs>): void =>
    setPrefs((current) => ({ ...current, ...patch }));

  const textArea = (
    key: keyof PersonalizationPrefs,
    placeholder: string,
    rows: number,
    labelId?: string,
  ) => (
    <div>
      {labelId === undefined || labelId === "" ? null : (
        <div className="mb-1.5 text-ui-base font-medium text-foreground">{intl.formatMessage({ id: labelId })}</div>
      )}
      <textarea
        className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest focus:border-brand"
        maxLength={TEXT_LIMIT}
        placeholder={placeholder}
        rows={rows}
        value={prefs[key]}
        onChange={(event) => update({ [key]: event.target.value } as Partial<PersonalizationPrefs>)}
      />
      <div className="mt-1 text-end text-ui-xs text-foreground-subtlest">
        {`${prefs[key].length} / ${TEXT_LIMIT}`}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6" data-personalization-section="true">
      <Card>
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "personalization.replyStyle" })}</CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "personalization.replyStyle.description" })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            onValueChange={(value) => update({ replyStyle: value as ReplyStyle })}
            value={prefs.replyStyle}
          >
            <SelectTrigger className="h-9 w-56 text-ui-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPLY_STYLES.map((style) => (
                <SelectItem key={style} value={style}>
                  {intl.formatMessage({ id: `personalization.style.${style}` })}
                  {/* 说明文字曾用 text-ui-xs + subtlest，下拉里小到几乎读不清；提到 ui-sm/subtle。 */}
                  <span className="ms-2 block text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: `personalization.style.${style}.hint` })}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="mt-4">
            <div className="mb-1.5 text-ui-base font-medium text-foreground">
              {intl.formatMessage({ id: "personalization.greeting" })}
            </div>
            <Input
              className="h-9 text-ui-sm"
              placeholder={intl.formatMessage({ id: "personalization.greeting.placeholder" })}
              value={prefs.greeting}
              onChange={(event) => update({ greeting: event.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "personalization.customInstructions" })}</CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "personalization.customInstructions.description" })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {textArea(
            "customInstructions",
            intl.formatMessage({ id: "personalization.customInstructions.placeholder" }),
            5,
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "personalization.identity" })}</CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "personalization.identity.description" })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IdentitySettingsSection
            identityService={input.identityService}
            pluginOutputStyles={input.pluginOutputStyles}
            settingsPersona={input.settingsPersona}
            outputStyleRef={input.outputStyleRef}
            onOutputStyleRefChange={input.onOutputStyleRefChange}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "personalization.persona" })}</CardTitle>
        </CardHeader>
        <CardContent>
          {textArea(
            "persona",
            intl.formatMessage({ id: "personalization.persona.placeholder" }),
            4,
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "personalization.longTermMemory" })}</CardTitle>
        </CardHeader>
        <CardContent>
          {textArea(
            "longTermMemory",
            intl.formatMessage({ id: "personalization.longTermMemory.placeholder" }),
            3,
          )}
        </CardContent>
      </Card>

      {/* 用户级默认指令：唯一事实源是 ~/.quin/AGENTS.md，注入所有会话；
          Quin 自有的回复风格 / 欢迎语 / 人设仍走本地偏好，两者共用同一页但互不覆盖。 */}
      {input.settingService ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {intl.formatMessage({ id: "settings.personalization.title" })}
            </CardTitle>
            <CardDescription>
              {intl.formatMessage({ id: "settings.personalization.description" })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UserInstructionsSection
              settingService={input.settingService}
              isDesktop={input.isDesktop ?? false}
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
