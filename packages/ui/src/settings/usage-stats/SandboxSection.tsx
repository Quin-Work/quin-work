import { useState } from "react";
import {
  SANDBOX_PRESET_NAMES,
  type SandboxPresetName,
  type SandboxSettings,
} from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Switch } from "@/components/ui/switch.js";

/**
 * 沙箱档位（PRD-Quin-Work.md FR-6.5 / FR-6.6）。
 *
 * 两条与"普通设置项"不同的地方，都是刻意的：
 *
 * 1. **选项是开关而不是单选**。档位在配置里就是**一组预设名的并集**（逐轴取严），
 *    用单选表达会撒谎——它暗示"选一个、另外的关掉"，而实际语义是"加一个、只会更严"。
 *    开关列表还顺带把"我看到的就是生效的全部"讲清楚了。
 * 2. **界面要说清哪些轴今天拦不住**。`network-deny` 与 `strict` 在今天的 Quin 上
 *    **没有 OS 级强制**（见 `probeSandboxCapabilities`），只说档位会让用户以为进程出不去了。
 *    所以每个选项的说明里直接写"尚未强制"，而不是等用户去翻文档。
 */

export function SandboxSection({
  onSave,
  sandbox,
}: {
  onSave: (next: SandboxSettings) => Promise<void>;
  sandbox: SandboxSettings | undefined;
}) {
  const { intl } = useQuinIntl();
  // 缺省显示**实际生效**的默认档（与 CLI 的 DefaultRuntimeConfig 一致），
  // 而不是空白——空白会让用户以为当前没有任何限制。
  const [presets, setPresets] = useState<readonly SandboxPresetName[]>(
    sandbox?.presets?.length ? (sandbox.presets as SandboxPresetName[]) : ["workspace-write", "network-deny"],
  );
  // OS 级沙箱（FR-6.2）：默认关。它**换掉的是会话工作区**（改用沙箱副本），不是"多一层检查"，
  // 所以说明里必须写清"改动留在副本里、不会自动合并"——否则用户会以为改的是自己的项目。
  const [osEnabled, setOsEnabled] = useState(sandbox?.osEnabled === true);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggle = (name: SandboxPresetName, enabled: boolean) => {
    const next = enabled
      ? [...new Set([...presets, name])]
      : presets.filter((entry) => entry !== name);
    setPresets(next);
    setStatus("idle");
    void onSave({ presets: next }).then(
      () => {
        setErrorMessage(null);
        setStatus("saved");
      },
      (error: unknown) => {
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : String(error));
      },
    );
  };

  const toggleOsEnabled = (enabled: boolean) => {
    setOsEnabled(enabled);
    setStatus("idle");
    // 两个字段一起存：只发 osEnabled 会覆盖掉档位（onSave 收到的是整份 SandboxSettings）。
    void onSave({ osEnabled: enabled, presets: [...presets] }).then(
      () => {
        setErrorMessage(null);
        setStatus("saved");
      },
      (error: unknown) => {
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : String(error));
      },
    );
  };

  return (
    <section className="overflow-hidden rounded-xl bg-surface" data-sandbox-settings="true">
      <div className="px-4 pt-3 text-ui-base font-medium text-foreground">
        {intl.formatMessage({ id: "settings.sandbox.title" })}
      </div>
      <p className="px-4 pb-2 pt-1 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.sandbox.hint" })}
      </p>
      <div>
        {SANDBOX_PRESET_NAMES.map((name) => (
          <div
            key={name}
            className="flex items-start justify-between gap-3 border-t border-border/50 px-4 py-3"
          >
            <div className="min-w-0">
              <div className="text-ui-base text-foreground">
                {intl.formatMessage({ id: `settings.sandbox.preset.${name}.title` })}
              </div>
              <p className="pt-0.5 text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: `settings.sandbox.preset.${name}.detail` })}
              </p>
            </div>
            <Switch
              checked={presets.includes(name)}
              onCheckedChange={(checked) => toggle(name, checked)}
            />
          </div>
        ))}
      </div>
      <div className="flex items-start justify-between gap-3 border-t border-border/50 px-4 py-3">
        <div className="min-w-0">
          <div className="text-ui-base text-foreground">
            {intl.formatMessage({ id: "settings.sandbox.osSandbox.title" })}
          </div>
          <p className="pt-0.5 text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.sandbox.osSandbox.detail" })}
          </p>
        </div>
        <Switch checked={osEnabled} onCheckedChange={(checked) => toggleOsEnabled(checked)} />
      </div>
      <p className="px-4 pb-3 pt-2 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.sandbox.enforcement" })}
      </p>
      {status === "saved" ? (
        <p className="px-4 pb-3 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.sandbox.saved" })}
        </p>
      ) : null}
      {status === "error" ? (
        <p className="px-4 pb-3 text-ui-sm text-danger">
          {intl.formatMessage({ id: "settings.sandbox.saveFailed" }, { message: errorMessage ?? "" })}
        </p>
      ) : null}
    </section>
  );
}
