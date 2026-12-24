import { normalizeVoiceSettings, type AppSettings } from "@quin/shared";

export function normalizeSettingsPatch(patch: Partial<AppSettings>): Partial<AppSettings> {
  const normalizedPatch = { ...patch };

  if (
    "locale" in normalizedPatch &&
    !("localePreference" in normalizedPatch) &&
    typeof normalizedPatch.locale === "string"
  ) {
    // locale 现在只表示已解析后的实际语言，localePreference 才表示用户偏好。
    // 兼容旧调用只写 locale 的路径，把它视为用户显式选择固定语言，避免下一次启动又回到 system。
    normalizedPatch.localePreference = normalizedPatch.locale;
  }

  if (
    "terminalFontFamily" in normalizedPatch &&
    typeof normalizedPatch.terminalFontFamily === "string"
  ) {
    // 终端字体覆盖需要支持清空后回到系统 profile 自动探测。
    // RPC 传输会吞掉 undefined，这里把空串归一成 undefined，避免旧字体一直残留。
    const trimmedTerminalFontFamily = normalizedPatch.terminalFontFamily.trim();
    normalizedPatch.terminalFontFamily =
      trimmedTerminalFontFamily.length > 0 ? trimmedTerminalFontFamily : undefined;
  }

  if ("integratedTerminalShell" in normalizedPatch) {
    const selection = normalizedPatch.integratedTerminalShell;
    if (selection?.mode === "auto") {
      // 设置页的“自动选择”表示移除用户覆盖，让 Bash 执行层继续使用当前平台的自动探测。
      normalizedPatch.integratedTerminalShell = undefined;
    } else if (selection?.mode === "shell") {
      normalizedPatch.integratedTerminalShell = {
        ...selection,
        id: selection.id.trim(),
        label: selection.label.trim(),
        path: selection.path.trim(),
      };
    }
  }

  if ("httpProxy" in normalizedPatch && typeof normalizedPatch.httpProxy === "string") {
    // 清空代理现在表示显式直连，不再回退用户 shell 环境变量。
    // RPC 会吞掉 undefined，这里把空串归一成 undefined，避免旧代理继续留在 setting.json。
    const trimmedHttpProxy = normalizedPatch.httpProxy.trim();
    normalizedPatch.httpProxy = trimmedHttpProxy.length > 0 ? trimmedHttpProxy : undefined;
  }

  if (
    "httpProxyNoProxy" in normalizedPatch &&
    typeof normalizedPatch.httpProxyNoProxy === "string"
  ) {
    // No Proxy 是代理策略的一部分，清空时必须删除旧值，
    // 否则下次启动 agent/renderer 仍会绕过显式代理。
    const trimmedHttpProxyNoProxy = normalizedPatch.httpProxyNoProxy.trim();
    normalizedPatch.httpProxyNoProxy =
      trimmedHttpProxyNoProxy.length > 0 ? trimmedHttpProxyNoProxy : undefined;
  }

  if (
    "httpProxyCaCertPath" in normalizedPatch &&
    typeof normalizedPatch.httpProxyCaCertPath === "string"
  ) {
    // 自定义 CA 必须来自设置页显式路径；清空输入时要删除旧值，
    // 否则重启后 agent 还会继续注入 NODE_EXTRA_CA_CERTS。
    const trimmedHttpProxyCaCertPath = normalizedPatch.httpProxyCaCertPath.trim();
    normalizedPatch.httpProxyCaCertPath =
      trimmedHttpProxyCaCertPath.length > 0 ? trimmedHttpProxyCaCertPath : undefined;
  }

  if (
    "quinEndpointOrigin" in normalizedPatch &&
    typeof normalizedPatch.quinEndpointOrigin === "string"
  ) {
    // 非生产 endpoint override 需要支持 Reset 清空；RPC/JSON 对 undefined 不稳定时，用空串也能回到默认生产域。
    const trimmedQuinEndpointOrigin = normalizedPatch.quinEndpointOrigin.trim();
    normalizedPatch.quinEndpointOrigin =
      trimmedQuinEndpointOrigin.length > 0 ? trimmedQuinEndpointOrigin : undefined;
  }

  if (
    "providerFamilyDomain" in normalizedPatch &&
    typeof normalizedPatch.providerFamilyDomain === "string"
  ) {
    // 退出/解绑当前 provider family 时需要清空运行域。
    // RPC 传输会吞掉 undefined，这里把空串归一成 undefined，避免旧选择继续影响 registry 过滤。
    const trimmedProviderFamilyDomain = normalizedPatch.providerFamilyDomain.trim();
    normalizedPatch.providerFamilyDomain =
      trimmedProviderFamilyDomain.length > 0 ? normalizedPatch.providerFamilyDomain : undefined;
  }

  if ("voice" in normalizedPatch) {
    // 语音设置（FR-14）：清空某一项表示"回到自动"。
    // 不能把空串留在 setting.json——协议侧的 `language` / `providerId` 都是非空串 schema，
    // 空串会在命令校验那一层被拒，症状是"设置里看着是自动，录音却始终失败"。
    normalizedPatch.voice = normalizeVoiceSettings(normalizedPatch.voice);
  }

  if (
    "dynamicWorkflowMode" in normalizedPatch &&
    (normalizedPatch.dynamicWorkflowMode as string | undefined) === ""
  ) {
    // docs/dynamic-workflow/launch.md「The user's choice」：选回服务端提供的模式等于删除选择，
    // 安装才能继续跟随服务端翻转。RPC 会吞掉 undefined，这里把空串哨兵归一成删除。
    normalizedPatch.dynamicWorkflowMode = undefined;
  }

  if (
    "launcherShortcut" in normalizedPatch &&
    typeof normalizedPatch.launcherShortcut === "string" &&
    normalizedPatch.launcherShortcut.trim().length === 0
  ) {
    // 旧 launcherShortcut 已并入 shortcutBindings.openLauncher；设置页改键时附带空串哨兵
    // 清除旧字段（RPC 会吞 undefined，空串在这里归一成删除）。
    normalizedPatch.launcherShortcut = undefined;
  }

  return normalizedPatch;
}
