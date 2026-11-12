import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { PlatformProvider } from "@/hooks/usePlatform.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { RemoteConnectionFields } from "@/RemoteConnectionFields.js";
import type { IPlatformService } from "@quin/shared";

const platform: IPlatformService = {
  activateOrSetWorkspace: vi.fn(),
  cancelRemoteConnection: vi.fn(),
  connectRemote: vi.fn(),
  detectShell: vi.fn(),
  getDataBaseDir: vi.fn(),
  getDefaultShell: vi.fn(),
  getShells: vi.fn(),
  isDockerAvailable: vi.fn(),
  isWindowsDesktop: vi.fn(),
  listDockerContainers: vi.fn(),
  listSSHConfigAliases: vi.fn(),
  listWSLDistros: vi.fn(),
  log: vi.fn(),
  notifyRendererReady: vi.fn(),
  onOAuthCallback: vi.fn(),
  onRemoteConnectionLog: vi.fn(),
  openExternal: vi.fn(),
  registerOAuthState: vi.fn(),
  selectDirectory: vi.fn(),
  selectFile: vi.fn(),
};

function renderRemoteConnectionFields(locale: "zh-CN" | "en-US") {
  return renderToStaticMarkup(
    createElement(
      PlatformProvider,
      { platform },
      createElement(
        QuinIntlProvider,
        { initialLocale: locale },
        createElement(RemoteConnectionFields, {
          kind: "ssh",
          host: "",
          port: "22",
          username: "",
          sshAuthMethod: "password",
          assetInstallMode: "local-download-upload",
          password: "",
          privateKeyPath: "",
          privateKeyPassphrase: "",
          wslDistro: "",
          wslDistros: [],
          dockerContainer: "",
          manualDockerContainer: "",
          serverUrl: "",
          serverName: "",
          serverToken: "",
          serverWorkspacePath: "",
          dockerContainers: [],
          dockerAvailable: null,
          sshConfigAliases: [],
          sshConfigAliasesLoading: false,
          sshConfigAliasesError: "",
          selectedSshConfigAlias: null,
          runtimeOptionsLoading: false,
          applySshConfigAlias: vi.fn(),
          clearSelectedSshConfigAlias: vi.fn(),
          setHost: vi.fn(),
          setPort: vi.fn(),
          setUsername: vi.fn(),
          setSshAuthMethod: vi.fn(),
          setAssetInstallMode: vi.fn(),
          setPassword: vi.fn(),
          setPrivateKeyPath: vi.fn(),
          setPrivateKeyPassphrase: vi.fn(),
          setWslDistro: vi.fn(),
          setDockerContainer: vi.fn(),
          setManualDockerContainer: vi.fn(),
          setServerUrl: vi.fn(),
          setServerName: vi.fn(),
          setServerToken: vi.fn(),
          setServerWorkspacePath: vi.fn(),
        }),
      ),
    ),
  );
}

describe("RemoteConnectionFields authentication method layout", () => {
  it("keeps SSH auth method options wide enough and non-wrapping for Chinese and English labels", () => {
    const zhHtml = renderRemoteConnectionFields("zh-CN");
    const enHtml = renderRemoteConnectionFields("en-US");

    // 认证方式现在的结构是「标签 + 分段控件」同一行：分段控件用 w-fit 撑开而不被压缩，
    // 每个选项固定 whitespace-nowrap（wrap 参数未开），因此中英文长标签都不会折行。
    for (const html of [zhHtml, enHtml]) {
      expect(html).toContain('data-slot="toggle-group"');
      expect(html).toContain("w-fit max-w-full");
      expect(html).toContain("whitespace-nowrap");
      expect(html).not.toContain("whitespace-normal");
      expect(html).toContain('data-testid="ssh-auth-password"');
      expect(html).toContain('data-testid="ssh-auth-private-key"');
      // 分段控件通过 aria-labelledby 关联左侧「认证方式」标签，保留可访问名称。
      expect(html).toContain("aria-labelledby=");
    }

    expect(zhHtml).toContain("认证方式");
    expect(zhHtml).toContain("密码");
    expect(zhHtml).toContain("私钥");
    expect(enHtml).toContain("Authentication method");
    expect(enHtml).toContain("Password");
    expect(enHtml).toContain("Private key");
  });
});
