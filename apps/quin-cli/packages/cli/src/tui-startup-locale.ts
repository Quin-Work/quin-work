import { createConfig } from "@quin/adapters/config";
import type { RuntimeConfigPatch } from "@quin/contracts";
import { resolveLocale, type SupportedLocale } from "@quin/i18n";
import type { GlobalOptions } from "@quin/shared-types";
import type { RunDependencies } from "./cli-types.js";

type ResolveTuiStartupLocaleInput = {
  deps: RunDependencies;
  options: GlobalOptions;
  workingDirectory: string;
};

const localeCliOverrides = (locale: GlobalOptions["locale"]): RuntimeConfigPatch | undefined =>
  locale
    ? {
        ui: {
          locale,
        },
      }
    : undefined;

export function resolveTuiStartupLocale({
  deps,
  options,
  workingDirectory,
}: ResolveTuiStartupLocaleInput): SupportedLocale {
  // `skipManagedPolicy`：这里只为了拿 ui.locale。托管策略坏掉时如果连语言都解析不出来，
  // 用户会看到一条**非本地化**的报错——诊断信息反而更难读。真正执行动作的命令仍走默认（fail-closed）。
  const configResult = createConfig({
    cliOverrides: localeCliOverrides(options.locale),
    env: deps.env ?? process.env,
    projectConfigPath: deps.projectConfigPath,
    skipManagedPolicy: true,
    skipUserConfig: deps.skipUserConfig,
    userConfigPath: deps.userConfigPath,
    workingDirectory,
  });

  // login-required startup renders local TUI panels before QuinApp
  // exists, so the CLI boundary must resolve persisted ui.locale itself.
  return resolveLocale(configResult.config.ui.locale, options.detectedLocale);
}
