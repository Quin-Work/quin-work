import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LOCALE,
  type AppSettings,
  type Locale,
  type PersistedWorkspaceSessionEntry,
  type RemoteTargetSnapshot,
  type SSHRemoteTargetSnapshot,
} from "../src/protocol.js";
import * as protocolModule from "../src/protocol.js";
import { SUPPORTED_LOCALES, resolveLocaleFromLanguageTag } from "../src/locale.js";
import { resolveStartupLocalWorkspaceSessionIndex } from "../src/workspaceSessionRestore.js";
import { buildSshRemoteHostKey } from "../src/remoteSshHostKey.js";
import {
  appSettingsPatchSchema,
  appSettingsSchema,
  localeSchema,
} from "../src/validationAppSettings.js";

/**
 * 共享协议（`packages/shared/src/protocol.ts`）的可观察契约。
 *
 * 这个文件 99% 是类型，运行时只剩一个 `DEFAULT_LOCALE`；类型本身不会让
 * `node --test` 变红。所以三类真实证据一起用，缺一类都会漏掉一半契约：
 * 1. **模块运行时面**：协议模块必须是「纯类型 + 显式常量」，不能多出半个 undefined；
 * 2. **落盘闸门（zod schema）**：`AppSettings` / 会话快照的 schema 是这些类型唯一的
 *    运行时校验口，合法样本必须过、越界取值必须被拒——只钉一侧就会出现「类型放宽了
 *    但 schema 没跟上」这种静默漂移；
 * 3. **真实消费者**：启动恢复、SSH 共享身份这类纯函数的入参就是协议类型，它们的
 *    行为反过来证明判别式与可选字段的语义，比复制一份类型更好用。
 *
 * 每条负例前面都有合法的基准样本，避免「因为别的原因失败」的假通过。
 */

function sshTarget(overrides: Partial<SSHRemoteTargetSnapshot> = {}): SSHRemoteTargetSnapshot {
  return { kind: "ssh", host: "10.0.0.5", username: "root", ...overrides };
}

function localEntry(workspacePath: string): PersistedWorkspaceSessionEntry {
  return { kind: "local", workspacePath };
}

function remoteEntry(
  workspacePath: string,
  target: RemoteTargetSnapshot = sshTarget(),
): PersistedWorkspaceSessionEntry {
  return {
    kind: "remote",
    workspacePath,
    target,
    lastOpenedAt: 1_700_000_000_000,
    lastConnectionStatus: "connected",
  };
}

function sessionsOf(entries: readonly PersistedWorkspaceSessionEntry[]): {
  lastWorkspaceSession: PersistedWorkspaceSessionEntry[];
} {
  return { lastWorkspaceSession: [...entries] };
}

test("协议模块的运行时面只有一个常量：默认语言是受支持的 en-US", () => {
  assert.equal(DEFAULT_LOCALE, "en-US");
  assert.ok(
    SUPPORTED_LOCALES.includes(DEFAULT_LOCALE),
    "兜底语言必须真的有目录，否则「判不出系统语言」会落到一个没有 catalog 的值上",
  );
  assert.deepEqual(
    Object.keys(protocolModule),
    ["DEFAULT_LOCALE"],
    "协议模块只允许显式值导出；出现别的键说明类型被写在了值位置",
  );
  for (const [name, value] of Object.entries(protocolModule)) {
    assert.notEqual(value, undefined, `${name} 不该是 undefined：类型导出必须写在类型位置`);
  }
});

test("Locale 成员与落盘校验器一一对应", () => {
  const declaredLocales: Locale[] = [
    "zh-CN",
    "en-US",
    "ja-JP",
    "ru-RU",
    "ko-KR",
    "es-ES",
    "pt-BR",
    "id-ID",
    "hi-IN",
    "tr-TR",
  ];
  assert.deepEqual(
    [...SUPPORTED_LOCALES],
    declaredLocales,
    "受支持语言表必须与 protocol 的 Locale 成员一致，否则会出现能选中但没有目录的语言",
  );
  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(localeSchema.safeParse(locale).success, true, `${locale} 必须能落盘`);
  }
});

test("地区变体、纯主语言、大小写与 system 都不是 Locale", () => {
  for (const value of ["zh-TW", "zh", "en", "zh-Hant", "en-us", "EN-US", "system", " en-US ", ""]) {
    assert.equal(localeSchema.safeParse(value).success, false, `${value} 不该被当成 Locale`);
  }
});

test("LocalePreference 只比 Locale 多一个 system", () => {
  for (const preference of ["system", "zh-CN", "en-US"]) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ localePreference: preference }).success,
      true,
      `${preference} 应该是合法偏好`,
    );
  }
  for (const preference of ["auto", "SYSTEM", "zh-TW", "en", ""]) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ localePreference: preference }).success,
      false,
      `${preference} 不是协议声明的偏好`,
    );
  }
});

test("语言标签能判出来时按主语言归一，只有判不出来才回落到 DEFAULT_LOCALE", () => {
  // 基准样本：能判出来的输入不能被兜底吞掉，否则下面的负例没有意义。
  assert.equal(resolveLocaleFromLanguageTag("zh-CN"), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTag("zh-Hans-CN"), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTag("zh_TW"), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTag("en-US"), "en-US");
  assert.equal(resolveLocaleFromLanguageTag("ja-JP"), "ja-JP");
  assert.equal(resolveLocaleFromLanguageTag("ru-RU"), "ru-RU");
  assert.equal(resolveLocaleFromLanguageTag("ko-KR"), "ko-KR");

  for (const tag of [undefined, null, "", "   ", "C", "POSIX", "klingon"]) {
    assert.equal(
      resolveLocaleFromLanguageTag(tag),
      DEFAULT_LOCALE,
      `${String(tag)} 判不出语言，应回落到兜底而不是落空`,
    );
  }
});

test("AppSettings 的两个必填字段缺失时由落盘校验器补默认，且默认语言与系统语言兜底是两条策略", () => {
  const minimal: AppSettings = { recentProjects: [], locale: "en-US" };
  assert.equal(
    appSettingsSchema.safeParse(minimal).success,
    true,
    "协议层的最小合法设置必须能落盘",
  );

  const parsed = appSettingsSchema.parse({});
  assert.equal(parsed.locale, "zh-CN");
  assert.deepEqual(parsed.recentProjects, []);
  assert.equal(parsed.localePreference, "system");
  assert.notEqual(
    parsed.locale,
    DEFAULT_LOCALE,
    "settings 缺省语言与「判不出系统语言」的兜底不是同一个常量，别把它们合并",
  );
  assert.equal(appSettingsSchema.safeParse({ locale: "zh-TW" }).success, false);
});

test("会话快照的 kind 是封闭判别式：local 与 remote 的合法样本都能落盘", () => {
  const parsed = appSettingsPatchSchema.safeParse(
    sessionsOf([localEntry("/w/demo"), remoteEntry("/srv/demo")]),
  );
  assert.equal(parsed.success, true);
  assert.ok(parsed.success);
  assert.deepEqual(
    parsed.data.lastWorkspaceSession?.map((entry) => entry.kind),
    ["local", "remote"],
  );
});

test("旧数据的本地会话缺 workspacePurpose 时归一为 project，显式值不被覆盖", () => {
  const legacy = appSettingsPatchSchema.parse({
    lastWorkspaceSession: [{ kind: "local", workspacePath: "/w/demo" }],
  });
  assert.deepEqual(legacy.lastWorkspaceSession, [
    { kind: "local", workspacePath: "/w/demo", workspacePurpose: "project" },
  ]);

  const explicit = appSettingsPatchSchema.parse(
    sessionsOf([{ kind: "local", workspacePath: "/w/demo", workspacePurpose: "conversation" }]),
  );
  assert.deepEqual(explicit.lastWorkspaceSession, [
    { kind: "local", workspacePath: "/w/demo", workspacePurpose: "conversation" },
  ]);
});

test("远程目标判别联合覆盖 ssh/wsl/docker 三种 kind", () => {
  const targets: RemoteTargetSnapshot[] = [
    { kind: "ssh", host: "host.example.com", username: "root" },
    {
      kind: "ssh",
      host: "host.example.com",
      username: "root",
      port: 2222,
      sshConfigAlias: "prod",
      privateKeyPath: "~/.ssh/id_ed25519",
      passwordCredentialKey: "quin:ssh:cred",
      privateKeyPassphraseCredentialKey: "quin:ssh:pass",
    },
    { kind: "wsl" },
    { kind: "wsl", distro: "Ubuntu", user: "dev" },
    { kind: "docker", container: "quin-dev" },
  ];

  for (const target of targets) {
    const result = appSettingsPatchSchema.safeParse(sessionsOf([remoteEntry("/srv/demo", target)]));
    assert.equal(result.success, true, `${target.kind} 目标应能落盘`);
  }
});

test("越界的 kind 与缺失的必填字段一律被拒", () => {
  // 基准：同结构但合法的条目必须过，否则下面的失败可能来自别的原因。
  assert.equal(appSettingsPatchSchema.safeParse(sessionsOf([localEntry("/w/demo")])).success, true);

  const badEntries: unknown[] = [
    { kind: "ftp", workspacePath: "/w/demo" },
    { kind: "local" },
    { kind: "local", workspacePath: "   " },
    {
      kind: "remote",
      workspacePath: "/srv/demo",
      lastOpenedAt: 1,
      lastConnectionStatus: "connected",
    },
    {
      kind: "remote",
      workspacePath: "/srv/demo",
      target: sshTarget(),
      lastOpenedAt: -1,
      lastConnectionStatus: "connected",
    },
    {
      kind: "remote",
      workspacePath: "/srv/demo",
      target: sshTarget(),
      lastOpenedAt: 1,
      lastConnectionStatus: "unknown",
    },
  ];
  for (const entry of badEntries) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ lastWorkspaceSession: [entry] }).success,
      false,
      `${String((entry as { kind?: unknown }).kind)} 的非法条目不该通过`,
    );
  }

  const badTargets: unknown[] = [
    { kind: "telnet", host: "host.example.com", username: "root" },
    { kind: "ssh", username: "root" },
    { kind: "ssh", host: "host.example.com" },
    { kind: "ssh", host: "host.example.com", username: "root", port: 0 },
    { kind: "ssh", host: "host.example.com", username: "root", port: 70000 },
    { kind: "docker" },
  ];
  for (const target of badTargets) {
    const result = appSettingsPatchSchema.safeParse(
      sessionsOf([{ ...remoteEntry("/srv/demo"), target } as PersistedWorkspaceSessionEntry]),
    );
    assert.equal(
      result.success,
      false,
      `${String((target as { kind?: unknown }).kind)} 目标缺少必填字段或取值越界`,
    );
  }
});

test("启动恢复只挑本地条目：向前找不到会回绕，找得到就不动", () => {
  const sessions = [remoteEntry("/srv/a"), localEntry("/w/b"), remoteEntry("/srv/c")];

  assert.equal(resolveStartupLocalWorkspaceSessionIndex(sessions, 1), 1);
  assert.equal(
    resolveStartupLocalWorkspaceSessionIndex(sessions, 0),
    1,
    "远程 tab 之后要找到后面那个本地条目",
  );
  assert.equal(
    resolveStartupLocalWorkspaceSessionIndex(sessions, 2),
    1,
    "已经是远程条目时回绕到前面的本地条目",
  );
  assert.equal(resolveStartupLocalWorkspaceSessionIndex(sessions, undefined), 1);
  assert.equal(
    resolveStartupLocalWorkspaceSessionIndex([localEntry("/w/a"), remoteEntry("/srv/b")], 1),
    0,
  );
});

test("启动恢复的越界索引被夹到两端，没有任何本地条目时返回 null", () => {
  const sessions = [remoteEntry("/srv/a"), localEntry("/w/b"), localEntry("/w/c")];

  assert.equal(resolveStartupLocalWorkspaceSessionIndex(sessions, 99), 2);
  assert.equal(resolveStartupLocalWorkspaceSessionIndex(sessions, -5), 1);
  assert.equal(resolveStartupLocalWorkspaceSessionIndex([remoteEntry("/srv/a")], 0), null);
  assert.equal(resolveStartupLocalWorkspaceSessionIndex([], 0), null);
  assert.equal(resolveStartupLocalWorkspaceSessionIndex([], undefined), null);
});

test("SSH 快照的凭据引用不进共享身份键", () => {
  const base = sshTarget({ passwordCredentialKey: "quin:ssh:cred-aaa" });
  assert.equal(
    buildSshRemoteHostKey(base),
    buildSshRemoteHostKey(sshTarget({ passwordCredentialKey: "quin:ssh:cred-bbb" })),
    "凭据键名只是 credentialService 的引用，不能因为换了键名就换一个 Host 身份",
  );
  assert.equal(
    buildSshRemoteHostKey(base),
    buildSshRemoteHostKey({ ...base, privateKeyPassphraseCredentialKey: "quin:ssh:pass-1" }),
    "私钥口令引用同样只用于建连",
  );

  // 反向基准：认证类别是真实差异（agent 与 password 不是同一个身份）。
  assert.notEqual(buildSshRemoteHostKey(base), buildSshRemoteHostKey(sshTarget()));
});

test("SSH 共享身份归一 host 并对齐缺省端口 22", () => {
  assert.equal(
    buildSshRemoteHostKey(sshTarget({ host: " 10.0.0.5 " })),
    buildSshRemoteHostKey(sshTarget()),
  );
  assert.equal(
    buildSshRemoteHostKey(sshTarget({ host: "Host.EXAMPLE.com" })),
    buildSshRemoteHostKey(sshTarget({ host: "host.example.com" })),
  );
  assert.equal(
    buildSshRemoteHostKey(sshTarget()),
    buildSshRemoteHostKey(sshTarget({ port: 22 })),
    "port 是可选字段，缺省必须等于协议约定的 22",
  );
});

test("不同 host、用户、端口与私钥路径必须是不同身份", () => {
  const base = sshTarget();

  assert.notEqual(
    buildSshRemoteHostKey(base),
    buildSshRemoteHostKey(sshTarget({ host: "10.0.0.6" })),
  );
  assert.notEqual(
    buildSshRemoteHostKey(base),
    buildSshRemoteHostKey(sshTarget({ username: "other" })),
  );
  assert.notEqual(buildSshRemoteHostKey(base), buildSshRemoteHostKey(sshTarget({ port: 2222 })));
  assert.notEqual(
    buildSshRemoteHostKey(base),
    buildSshRemoteHostKey(sshTarget({ privateKeyPath: "~/.ssh/id_ed25519" })),
  );
});

test("设置里的其它判别式联合同样只接受协议声明的取值", () => {
  const legalShells = [
    { mode: "auto" },
    {
      mode: "shell",
      dialect: "cmd",
      id: "cmd",
      label: "cmd",
      path: "C:/Windows/System32/cmd.exe",
    },
    {
      mode: "shell",
      dialect: "git-bash",
      id: "bash",
      label: "Git Bash",
      path: "C:/Program Files/Git/bin/bash.exe",
    },
  ];
  for (const shell of legalShells) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ integratedTerminalShell: shell }).success,
      true,
      "合法的终端 shell 选择必须能落盘",
    );
  }

  const illegalShells = [
    { mode: "shell" },
    { mode: "shell", dialect: "powershell", id: "pwsh", label: "pwsh", path: "C:/pwsh.exe" },
    { mode: "shell", dialect: "cmd", id: "cmd", label: "cmd", path: "   " },
    { dialect: "cmd" },
    { mode: "cmd" },
  ];
  for (const shell of illegalShells) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ integratedTerminalShell: shell }).success,
      false,
      "越界的 dialect 或缺必填字段的 shell 选择不该通过",
    );
  }

  for (const behavior of ["queue", "guide"]) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ quinInteractionBehavior: behavior }).success,
      true,
    );
  }
  assert.equal(
    appSettingsPatchSchema.safeParse({ quinInteractionBehavior: "interrupt" }).success,
    false,
  );

  for (const channel of ["stable", "preview"]) {
    assert.equal(
      appSettingsPatchSchema.safeParse({ skippedElectronUpdateVersions: { [channel]: "3.14.0" } })
        .success,
      true,
    );
  }
  assert.equal(
    appSettingsPatchSchema.safeParse({ skippedElectronUpdateVersions: { stable: "  " } }).success,
    false,
    "空版本号不是合法的跳过记录",
  );
});

test("只有 locale 的旧配置把该语言固化成显式偏好，已有偏好与空配置不被动", () => {
  // 合法的基准样本：这两个字段都能单独落盘，下面的迁移断言才有意义。
  assert.equal(appSettingsSchema.safeParse({ locale: "zh-CN" }).success, true);
  assert.equal(
    appSettingsSchema.safeParse({ locale: "zh-CN", localePreference: "system" }).success,
    true,
  );

  assert.equal(
    appSettingsSchema.parse({ locale: "zh-CN" }).localePreference,
    "zh-CN",
    "旧 setting.json 只有 locale 时不能升级成 system，否则界面语言会被系统语言顶掉",
  );
  assert.equal(
    appSettingsSchema.parse({ locale: "zh-CN", localePreference: "system" }).localePreference,
    "system",
    "显式偏好不能被 locale 覆盖",
  );
  assert.equal(appSettingsSchema.parse({}).localePreference, "system");
});
