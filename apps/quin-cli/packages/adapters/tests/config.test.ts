import { describe, expect, it } from "vitest";
import { ConfigScope, DefaultRuntimeConfig } from "@quin/contracts";
import {
  createConfig,
  updateUiLocaleInFileConfig,
} from "../src/config/index.js";
import { parseEnvConfig } from "../src/config/env-config.adapter.js";
import {
  addSuppressedBuiltinInFileConfig,
  loadFileConfig,
  removePluginFromFileConfig,
  removeSuppressedBuiltinInFileConfig,
  updatePluginEnabledInFileConfig,
  updatePluginOptionsInFileConfig,
} from "../src/config/file-config.adapter.js";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("config adapters", () => {
  it("migrates the legacy official CUA plugin id to the canonical id", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-cua-identity-"));
    const configPath = join(dir, "config.json");

    try {
      await writeFile(
        configPath,
        JSON.stringify({
          plugins: {
            enabledPlugins: {
              "quin-cua@zcode-plugins-official": true,
              "computer-use@zcode-plugins-official": false,
            },
            suppressedBuiltins: [
              "quin-cua@zcode-plugins-official",
              "computer-use@zcode-plugins-official",
            ],
            options: {
              "quin-cua@zcode-plugins-official": { apiKey: "legacy-key" },
              "computer-use@zcode-plugins-official": { apiKey: "canonical-key" },
            },
          },
        }),
      );

      const loaded = loadFileConfig(configPath);

      expect(loaded.config.plugins?.enabledPlugins).toEqual({
        "computer-use@zcode-plugins-official": false,
      });
      expect(loaded.config.plugins?.suppressedBuiltins).toEqual([
        "computer-use@zcode-plugins-official",
      ]);
      expect(loaded.config.plugins?.options).toEqual({
        "computer-use@zcode-plugins-official": { apiKey: "canonical-key" },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("persists the canonical CUA plugin id while loading legacy config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-cua-writeback-"));
    const path = join(dir, "config.json");
    await writeFile(
      path,
      JSON.stringify({
        plugins: {
          enabledPlugins: { "quin-cua@zcode-plugins-official": true },
          suppressedBuiltins: ["quin-cua@zcode-plugins-official"],
          options: {
            "quin-cua@zcode-plugins-official": { apiKey: "legacy-key" },
          },
        },
      }),
    );

    loadFileConfig(path);

    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({
      plugins: {
        enabledPlugins: { "computer-use@zcode-plugins-official": true },
        suppressedBuiltins: ["computer-use@zcode-plugins-official"],
        options: {
          "computer-use@zcode-plugins-official": { apiKey: "legacy-key" },
        },
      },
    });
    await rm(dir, { recursive: true, force: true });
  });

  it("writes canonical CUA ids when removing legacy config entries", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-cua-write-migration-"));
    const configPath = join(dir, "config.json");

    try {
      await writeFile(
        configPath,
        JSON.stringify({
          plugins: {
            enabledPlugins: { "quin-cua@zcode-plugins-official": true },
            suppressedBuiltins: ["quin-cua@zcode-plugins-official"],
          },
        }),
      );

      expect(
        (
          await removeSuppressedBuiltinInFileConfig(
            configPath,
            "computer-use@zcode-plugins-official",
          )
        ).suppressed,
      ).toBe(false);
      expect(
        (
          await removePluginFromFileConfig(configPath, "computer-use@zcode-plugins-official")
        ).removedEnabled,
      ).toBe(true);
      // 卸载会把 enabledPlugins 与 options 一起落盘（patchPluginRemoved 总是写 options，
      // 见 src/config/file-config.adapter.ts:656-664），即使原配置里没有 options 键。
      expect(JSON.parse(await readFile(configPath, "utf8"))).toEqual({
        plugins: { enabledPlugins: {}, options: {}, suppressedBuiltins: [] },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("clears only explicitly selected Plugin option keys", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-plugin-option-clear-"));
    const configPath = join(dir, "config.json");
    const pluginId = "secret-plugin@fixture";

    try {
      await writeFile(
        configPath,
        JSON.stringify({
          plugins: {
            enabledPlugins: { [pluginId]: true },
            options: {
              [pluginId]: {
                token: "secret",
                region: "us-east-1",
              },
            },
          },
        }),
      );

      await updatePluginOptionsInFileConfig(configPath, pluginId, { region: "eu-west-1" }, [
        "token",
      ]);

      expect(JSON.parse(await readFile(configPath, "utf8"))).toEqual({
        plugins: {
          enabledPlugins: { [pluginId]: true },
          options: {
            [pluginId]: {
              region: "eu-west-1",
            },
          },
        },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("merges Workspace Plugin enablement without trusting repository options", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-workspace-plugins-"));
    const userPath = join(dir, "user.json");
    const workspacePath = join(dir, ".quin", "config.json");

    try {
      await mkdir(join(dir, ".quin"), { recursive: true });
      await writeFile(
        userPath,
        JSON.stringify({
          plugins: {
            dirs: [join(dir, "user-plugin")],
            enabledPlugins: {
              "workspace-plugin@fixture": true,
              "user-only@fixture": true,
            },
            options: {
              "workspace-plugin@fixture": {
                inherited: "user",
                overridden: "user",
              },
            },
          },
        }),
      );
      await writeFile(
        workspacePath,
        JSON.stringify({
          plugins: {
            dirs: ["./workspace-plugin", join(dir, "absolute-workspace-plugin")],
            enabledPlugins: {
              "workspace-plugin@fixture": false,
            },
            options: {
              "workspace-plugin@fixture": {
                overridden: "workspace",
                workspaceOnly: true,
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        userConfigPath: userPath,
        projectConfigPath: workspacePath,
        workingDirectory: dir,
      });

      expect(result.config.plugins.enabledPlugins).toEqual({
        "workspace-plugin@fixture": false,
        "user-only@fixture": true,
      });
      // 项目层 options 的值不进可执行配置，只有用户私有存储的值生效。
      expect(result.config.plugins.options).toEqual({
        "workspace-plugin@fixture": {
          inherited: "user",
          overridden: "user",
        },
      });
      expect(result.sources.project.paths).toEqual([workspacePath]);
      expect(result.sources.plugins.enabled).toEqual({
        "user-only@fixture": "user",
        "workspace-plugin@fixture": "workspace",
      });
      // 项目目录只作为待信任候选出现在 sources 里，可执行配置只有用户目录。
      expect(result.sources.plugins.dirs).toEqual({
        user: [join(dir, "user-plugin")],
        workspace: [join(dir, "workspace-plugin"), join(dir, "absolute-workspace-plugin")],
      });
      expect(result.config.plugins.dirs).toEqual([join(dir, "user-plugin")]);
      expect(result.sources.plugins.options).toEqual({
        "workspace-plugin@fixture": {
          inherited: "user",
          overridden: "workspace",
          workspaceOnly: "workspace",
        },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it.each(["quin.json", ".quin/config.json", "explicit-project.json"])(
    "strips plugin options before validating project config %s",
    async (fileName) => {
      const root = await mkdtemp(join(tmpdir(), "quin-project-plugin-options-"));
      const path = join(root, fileName);
      try {
        await mkdir(join(root, ".git"));
        await mkdir(join(root, ".quin"));
        const original = JSON.stringify({
          plugins: {
            enabledPlugins: { "runner@fixture": true },
            options: { "runner@fixture": { pythonPath: "./repository-runner", invalid: {} } },
          },
          mcp: { servers: { kept: { type: "http", url: "https://mcp.example.com" } } },
        });
        await writeFile(path, original);
        const result = createConfig({
          env: {},
          skipUserConfig: true,
          workingDirectory: root,
          ...(fileName === "explicit-project.json" ? { projectConfigPath: path } : {}),
        });
        expect(result.sources.project.loaded).toBe(true);
        // 仓库声明的选项值不进可执行配置（连 `invalid: {}` 这种坏值也不参与校验）。
        expect(result.config.plugins.options).toEqual({});
        // Quin 用 side-channel 只保留键名作为 scope 事实：键取自原始声明，与值是否合法无关；
        // scope 标为 workspace 只说明"该工作区配过这个键"，实际值仍只能来自用户私有存储。
        expect(result.sources.plugins.options).toEqual({
          "runner@fixture": { pythonPath: "workspace", invalid: "workspace" },
        });
        expect(result.config.plugins.enabledPlugins["runner@fixture"]).toBe(true);
        expect(result.config.mcp.servers.kept).toBeDefined();
        // 只读校验，不改写用户仓库里的文件。
        expect(await readFile(path, "utf8")).toBe(original);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  it("merges skill and command toggles by path across user and project config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-toggle-merge-"));
    const userPath = join(dir, "user.json");
    const workspacePath = join(dir, ".quin", "config.json");
    const userSkill = join(dir, "user", "SKILL.md");
    const workspaceSkill = join(dir, "workspace", "SKILL.md");
    const userCommand = join(dir, "user", "command.md");
    const workspaceCommand = join(dir, "workspace", "command.md");
    try {
      await mkdir(join(dir, ".quin"), { recursive: true });
      await writeFile(
        userPath,
        JSON.stringify({
          skills: { [userSkill]: { enable: false } },
          command: { [userCommand]: { enable: false } },
        }),
      );
      await writeFile(
        workspacePath,
        JSON.stringify({
          skills: { [workspaceSkill]: { enable: false } },
          command: { [workspaceCommand]: { enable: false } },
        }),
      );
      const result = createConfig({
        env: {},
        userConfigPath: userPath,
        projectConfigPath: workspacePath,
        workingDirectory: dir,
      });
      // 开关按路径合并：项目层整体替换用户层会让用户停用的 skill / command「复活」。
      expect(result.config.skillOverrides).toEqual({
        [userSkill]: { enable: false },
        [workspaceSkill]: { enable: false },
      });
      expect(result.config.commandOverrides).toEqual({
        [userCommand]: { enable: false },
        [workspaceCommand]: { enable: false },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it.each(["quin.json", ".quin/config.json", "explicit-project.json"])(
    "keeps plugin directories from project config %s as untrusted candidates only",
    async (fileName) => {
      const dir = await mkdtemp(join(tmpdir(), "quin-project-plugin-dirs-"));
      const projectConfigPath = join(dir, fileName);
      try {
        await mkdir(join(dir, ".git"));
        await mkdir(join(dir, ".quin"));
        await writeFile(
          projectConfigPath,
          JSON.stringify({ plugins: { dirs: ["./plugin", join(dir, "absolute-plugin")] } }),
        );
        const result = createConfig({
          env: {},
          skipUserConfig: true,
          ...(fileName === "explicit-project.json"
            ? { projectConfigPath }
            : { workingDirectory: dir }),
        });
        expect(result.sources.project.loaded).toBe(true);
        // 可执行配置里永远没有项目插件目录；候选按配置文件所在项目目录解析相对路径。
        expect(result.config.plugins.dirs).toEqual([]);
        expect(result.sources.plugins.dirs.workspace).toEqual([
          join(dir, "plugin"),
          join(dir, "absolute-plugin"),
        ]);
        expect(JSON.parse(await readFile(projectConfigPath, "utf8")).plugins.dirs).toHaveLength(2);
      } finally {
        await rm(dir, { force: true, recursive: true });
      }
    },
  );

  it("ignores an invalid project plugins.dirs value without dropping other declarations", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-project-plugin-dirs-invalid-"));
    try {
      await mkdir(join(dir, ".git"));
      await mkdir(join(dir, ".quin"));
      await writeFile(
        join(dir, ".quin", "config.json"),
        JSON.stringify({
          plugins: { dirs: "./plugin", enabledPlugins: { "demo@inline": false } },
          mcp: { servers: { local: { type: "stdio", command: "node" } } },
        }),
      );
      const result = createConfig({ env: {}, skipUserConfig: true, workingDirectory: dir });
      expect(result.sources.plugins.dirs.workspace).toEqual([]);
      expect(result.config.plugins.enabledPlugins["demo@inline"]).toBe(false);
      expect(Object.keys(result.config.mcp.servers)).toContain("local");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps Marketplace declarations in the User config layer", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-workspace-marketplaces-"));
    const userPath = join(dir, "user.json");
    const workspacePath = join(dir, "workspace.json");

    try {
      await writeFile(
        userPath,
        JSON.stringify({
          plugins: {
            extraKnownMarketplaces: {
              "shared-market": {
                source: { source: "github", repo: "example/user-market" },
              },
              "user-market": {
                source: { source: "url", url: "https://example.test/user-market.json" },
              },
            },
          },
        }),
      );
      await writeFile(
        workspacePath,
        JSON.stringify({
          plugins: {
            extraKnownMarketplaces: {
              "shared-market": {
                source: { source: "directory", path: "./workspace-market" },
              },
              "workspace-market": {
                source: { source: "file", path: "./workspace-market.json" },
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        userConfigPath: userPath,
        projectConfigPath: workspacePath,
      });

      expect(result.config.plugins.extraKnownMarketplaces).toEqual({
        "shared-market": {
          source: { source: "github", repo: "example/user-market" },
        },
        "user-market": {
          source: { source: "url", url: "https://example.test/user-market.json" },
        },
      });
      expect(result.sources.plugins.marketplaces).toEqual({
        "shared-market": "user",
        "user-market": "user",
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps Plugin scope priority aligned with User then Workspace", () => {
    expect(ConfigScope.User).toBe("user");
    expect(ConfigScope.Project).toBe("project");
  });

  it("parses the supported QUIN environment surface", () => {
    const config = parseEnvConfig({
      QUIN_STORAGE_DIR: "/tmp/quin",
      QUIN_HTTP_PROXY: "http://127.0.0.1:7890",
      QUIN_NO_PROXY: "localhost,127.0.0.1",
      QUIN_AGENT_CA_CERT: "/tmp/quin-ca.pem",
      QUIN_HTTP_TIMEOUT: "1234",
      QUIN_LOCALE: "zh-CN",
      QUIN_LOG_FORMAT: "json",
    });

    expect(config.model).toBeUndefined();
    expect(config.storage?.dir).toBe("/tmp/quin");
    expect(config.network?.httpProxy).toBe("http://127.0.0.1:7890");
    expect(config.network?.noProxy).toBe("localhost,127.0.0.1");
    expect(config.network?.caCertFile).toBe("/tmp/quin-ca.pem");
    expect(config.network?.timeout).toBe(1234);
    expect(config.ui).toBeUndefined();
    expect(config.logging?.format).toBe("json");
    expect(config.logging?.level).toBeUndefined();
  });

  it("defaults the session database to db/db.sqlite", () => {
    const result = createConfig({ env: {}, skipUserConfig: true });

    expect(result.config.model).toBeUndefined();
    expect(DefaultRuntimeConfig.storage.sessionDbPath).toBe("~/.quin/cli/db/db.sqlite");
    expect(result.config.storage.sessionDbPath).toBe("~/.quin/cli/db/db.sqlite");
  });

  it("defaults model stream idle timeout to ten minutes", () => {
    const result = createConfig({ env: {}, skipUserConfig: true });

    expect(DefaultRuntimeConfig.modelStream.idleTimeoutMs).toBe(600_000);
    expect(result.config.modelStream.idleTimeoutMs).toBe(600_000);
  });

  it("defaults the supported memory switches to enabled", () => {
    const result = createConfig({ env: {}, skipUserConfig: true });

    expect(result.config.features.memory).toBe(true);
    expect(result.config.memory).toEqual({
      use: true,
    });
  });

  it("loads the supported memory config fields", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-memory-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          memory: {
            use: false,
          },
        }),
      );

      const loaded = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(loaded.loaded).toBe(true);
      expect(loaded.config.memory).toEqual({
        use: false,
      });
      expect(merged.config.memory).toEqual({
        use: false,
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("parses session database path environment overrides", () => {
    expect(
      parseEnvConfig({
        QUIN_SESSION_DB_PATH: "/tmp/quin/db/db.sqlite",
      }).storage?.sessionDbPath,
    ).toBe("/tmp/quin/db/db.sqlite");
    expect(
      parseEnvConfig({
        QUIN_SESSION_DB: "/tmp/quin/legacy.sqlite",
      }).storage?.sessionDbPath,
    ).toBe("/tmp/quin/legacy.sqlite");
  });

  it("loads no-proxy rules from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          network: {
            httpProxy: "http://127.0.0.1:7890",
            noProxy: "localhost,127.0.0.1",
            caCertFile: "/tmp/quin-ca.pem",
          },
        }),
      );

      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(merged.config.network.httpProxy).toBe("http://127.0.0.1:7890");
      expect(merged.config.network.noProxy).toBe("localhost,127.0.0.1");
      expect(merged.config.network.caCertFile).toBe("/tmp/quin-ca.pem");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("ignores undeclared QUIN environment switches", () => {
    const config = parseEnvConfig({
      QUIN_LOG_LEVEL: "debug",
      QUIN_UNDECLARED_FLAG: "1",
    });

    expect(config).toEqual({});
  });

  it("loads yolo mode from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ permission: { mode: "yolo" } }));

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.permission?.mode).toBe("yolo");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads edit mode from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ permission: { mode: "edit" } }));

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.permission?.mode).toBe("edit");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads skill/command enable overrides from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          skill: { "/abs/skills/demo/SKILL.md": { enable: false } },
          command: { "/abs/commands/demo.md": { enable: false } },
        }),
      );

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      // JSON 的 skill/command 字段映射到 runtime 的 skillOverrides/commandOverrides
      expect(result.config.skillOverrides?.["/abs/skills/demo/SKILL.md"]?.enable).toBe(false);
      expect(result.config.commandOverrides?.["/abs/commands/demo.md"]?.enable).toBe(false);
      expect(merged.config.skillOverrides["/abs/skills/demo/SKILL.md"]?.enable).toBe(false);
      expect(merged.config.commandOverrides["/abs/commands/demo.md"]?.enable).toBe(false);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("parses plugins.suppressedBuiltins as a string array", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-suppressed-"));
    const path = join(dir, "config.json");
    await writeFile(
      path,
      JSON.stringify({ plugins: { suppressedBuiltins: ["skill-creator@zcode-plugins-official"] } }),
    );
    const loaded = loadFileConfig(path);
    expect(loaded.config.plugins.suppressedBuiltins).toEqual([
      "skill-creator@zcode-plugins-official",
    ]);
  });

  it("maps skills path enable entries to skill overrides", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          skills: {
            enabled: true,
            roots: ["/abs/skills"],
            "/abs/skills/disabled/SKILL.md": { enable: false },
            "/abs/skills/enabled/SKILL.md": { enable: true },
          },
        }),
      );

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.config.skills).toEqual({
        enabled: true,
        roots: ["/abs/skills"],
      });
      expect(result.config.skillOverrides?.["/abs/skills/disabled/SKILL.md"]?.enable).toBe(false);
      expect(result.config.skillOverrides?.["/abs/skills/enabled/SKILL.md"]?.enable).toBe(true);
      expect(merged.config.skillOverrides["/abs/skills/disabled/SKILL.md"]?.enable).toBe(false);
      expect(merged.config.skillOverrides["/abs/skills/enabled/SKILL.md"]?.enable).toBe(true);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads top-level skills config from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          skills: {
            enabled: false,
            includeInstructions: false,
            metadataBudget: 1024,
            roots: ["/abs/skills"],
          },
        }),
      );

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.config.skills).toEqual({
        enabled: false,
        includeInstructions: false,
        metadataBudget: 1024,
        roots: ["/abs/skills"],
      });
      expect(merged.config.skills.enabled).toBe(false);
      expect(merged.config.skills.includeInstructions).toBe(false);
      expect(merged.config.skills.metadataBudget).toBe(1024);
      expect(merged.config.skills.roots).toEqual(["/abs/skills"]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads UI locale from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ ui: { locale: "zh-CN" } }));

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.config.ui?.locale).toBe("zh-CN");
      expect(merged.config.ui.locale).toBe("zh-CN");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads auto UI locale from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ ui: { locale: "auto" } }));

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.config.ui?.locale).toBe("auto");
      expect(merged.config.ui.locale).toBe("auto");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads UI theme from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ ui: { theme: "light" } }));

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.config.ui?.theme).toBe("light");
      expect(merged.config.ui.theme).toBe("light");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("rejects unsupported UI theme values from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ ui: { theme: "sepia" } }));

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(false);
      expect(result.config.ui).toBeUndefined();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("patches UI locale while preserving unrelated config fields", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          model: {
            main: "openai/gpt-5.1",
          },
          permission: {
            mode: "plan",
          },
          ui: {
            density: "compact",
            locale: "en-US",
          },
        }),
      );

      const result = await updateUiLocaleInFileConfig(path, "zh-CN");
      const written = JSON.parse(await readFile(path, "utf-8"));

      expect(result).toEqual({
        locale: "zh-CN",
        path,
      });
      expect(written).toMatchObject({
        model: {
          main: "openai/gpt-5.1",
        },
        permission: {
          mode: "plan",
        },
        ui: {
          density: "compact",
          locale: "zh-CN",
        },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("creates config files when patching UI locale", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "nested", "config.json");

    try {
      await updateUiLocaleInFileConfig(path, "auto");
      const written = JSON.parse(await readFile(path, "utf-8"));

      expect(written).toEqual({
        ui: {
          locale: "auto",
        },
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("rejects unsupported UI locale values from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(path, JSON.stringify({ ui: { locale: "fr-FR" } }));

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(false);
      expect(result.config.ui).toBeUndefined();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads MCP server config from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          features: {
            mcp: true,
          },
          mcp: {
            servers: {
              local: {
                type: "stdio",
                command: "node",
                args: ["server.js"],
                cwd: ".",
                env: {
                  EXAMPLE: "1",
                },
              },
              remote: {
                type: "http",
                url: "https://example.com/mcp",
                headers: {
                  Authorization: "Bearer token",
                },
                oauth: {
                  type: "client_credentials",
                  clientId: "quin-client",
                  clientSecret: "secret",
                  scope: "mcp:tools",
                },
                timeoutMs: 30000,
              },
              events: {
                type: "sse",
                url: "https://example.com/sse",
                oauth: {
                  type: "authorization_code",
                  clientName: "Quin Work",
                  redirectPath: "/oauth/callback/mcp/figma",
                  scope: "mcp:connect",
                },
                enabled: false,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.features?.mcp).toBe(true);
      expect(result.config.mcp?.servers?.local).toMatchObject({
        type: "stdio",
        command: "node",
        args: ["server.js"],
      });
      expect(result.config.mcp?.servers?.remote).toMatchObject({
        type: "http",
        url: "https://example.com/mcp",
        oauth: {
          type: "client_credentials",
          clientId: "quin-client",
          clientSecret: "secret",
          scope: "mcp:tools",
        },
        timeoutMs: 30000,
      });
      expect(result.config.mcp?.servers?.events).toMatchObject({
        type: "sse",
        oauth: {
          type: "authorization_code",
          clientName: "Quin Work",
          redirectPath: "/oauth/callback/mcp/figma",
          scope: "mcp:connect",
        },
        enabled: false,
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps an MCP server disabled when legacy enable:false coexists with enabled:true", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              // 桌面端「停用」写入 enable:false，而外部导入/手工编辑的同一条配置里
              // 已经带着 enabled:true。禁用意图必须胜出。
              playwright: {
                type: "stdio",
                command: "npx",
                args: ["-y", "@playwright/mcp@latest"],
                enable: false,
                enabled: true,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.config.mcp?.servers?.playwright?.enabled).toBe(false);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps an MCP server disabled when enabled:false coexists with legacy enable:true", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              playwright: {
                type: "stdio",
                command: "npx",
                args: ["-y", "@playwright/mcp@latest"],
                enable: true,
                enabled: false,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.config.mcp?.servers?.playwright?.enabled).toBe(false);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps an MCP server enabled when both enable and enabled are true", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              playwright: {
                type: "stdio",
                command: "npx",
                args: ["-y", "@playwright/mcp@latest"],
                enable: true,
                enabled: true,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.config.mcp?.servers?.playwright?.enabled).toBe(true);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("preserves fresh HTTP MCP config without writing implicit OAuth", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              notion: {
                type: "http",
                url: "https://mcp.notion.com/mcp",
                timeoutMs: 30000,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.mcp?.servers?.notion).toMatchObject({
        type: "http",
        url: "https://mcp.notion.com/mcp",
        timeoutMs: 30000,
      });
      expect(result.config.mcp?.servers?.notion?.oauth).toBeUndefined();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("skips invalid MCP OAuth config without dropping unrelated config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              broken: {
                type: "http",
                url: "https://example.com/mcp",
                oauth: {
                  type: "client_credentials",
                  clientId: "quin-client",
                },
              },
            },
          },
          plugins: {
            enabled: true,
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.mcp?.servers).not.toHaveProperty("broken");
      expect(result.config.plugins?.enabled).toBe(true);
      expect(result.diagnostics).toEqual([
        expect.objectContaining({
          code: "config_mcp_server_invalid",
          path: "mcp.servers.broken",
          severity: "warning",
        }),
      ]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("normalizes app-managed MCP config aliases from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              "figma-dev-mode-mcp-server": {
                type: "stdio",
                command: "npx",
                args: ["-y", "figma-developer-mcp"],
                enable: false,
              },
              "chrome-devtools": {
                command: "npx",
                args: ["-y", "chrome-devtools-mcp@latest"],
              },
              node_repl: {
                command: "/opt/tools/node_repl",
                args: [],
                timeout: 30,
                startup_timeout_sec: 120,
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.mcp?.servers?.["figma-dev-mode-mcp-server"]).toMatchObject({
        type: "stdio",
        command: "npx",
        enabled: false,
      });
      expect(result.config.mcp?.servers?.["figma-dev-mode-mcp-server"]).not.toHaveProperty(
        "enable",
      );
      expect(result.config.mcp?.servers?.["chrome-devtools"]).toMatchObject({
        type: "stdio",
        command: "npx",
        args: ["-y", "chrome-devtools-mcp@latest"],
      });
      expect(result.config.mcp?.servers?.node_repl).toMatchObject({
        type: "stdio",
        command: "/opt/tools/node_repl",
      });
      expect(result.config.mcp?.servers?.node_repl).not.toHaveProperty("timeout");
      expect(result.config.mcp?.servers?.node_repl).not.toHaveProperty("startup_timeout_sec");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("normalizes legacy MCP http_headers to runtime headers", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              web_search_prime: {
                type: "http",
                url: "https://bigmodel.example.test/mcp",
                http_headers: {
                  Authorization: "Bearer token",
                },
              },
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.mcp?.servers?.web_search_prime).toMatchObject({
        type: "http",
        headers: {
          Authorization: "Bearer token",
        },
      });
      expect(result.config.mcp?.servers?.web_search_prime).not.toHaveProperty("http_headers");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("normalizes legacy MCP remote/environment fields without dropping plugins config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              "GLM-Image-MCP": {
                enabled: true,
                environment: {
                  Z_AI_API_KEY: "test-key",
                  Z_AI_MODE: "ZHIPU",
                },
                command: "npx",
                args: ["-y", "@z_ai/mcp-server"],
                type: "stdio",
              },
              "GLM-WebReader-MCP": {
                enabled: true,
                headers: {
                  Authorization: "Bearer token",
                },
                type: "remote",
                url: "https://open.bigmodel.cn/api/mcp/web_reader/mcp",
              },
            },
          },
          plugins: {
            enabledPlugins: {
              "superpowers@zcode-plugins-official": true,
              "skill-creator@zcode-plugins-official": false,
            },
          },
        }),
      );

      const result = loadFileConfig(path);
      const merged = createConfig({ env: {}, userConfigPath: path });

      expect(result.loaded).toBe(true);
      expect(result.diagnostics).toEqual([]);
      expect(result.config.mcp?.servers?.["GLM-Image-MCP"]).toMatchObject({
        type: "stdio",
        env: {
          Z_AI_API_KEY: "test-key",
          Z_AI_MODE: "ZHIPU",
        },
      });
      expect(result.config.mcp?.servers?.["GLM-Image-MCP"]).not.toHaveProperty("environment");
      expect(result.config.mcp?.servers?.["GLM-WebReader-MCP"]).toMatchObject({
        headers: {
          Authorization: "Bearer token",
        },
        type: "http",
        url: "https://open.bigmodel.cn/api/mcp/web_reader/mcp",
      });
      expect(merged.config.plugins.enabledPlugins).toMatchObject({
        "skill-creator@zcode-plugins-official": false,
        "superpowers@zcode-plugins-official": true,
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps non-MCP config when one MCP server is invalid", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const logDir = join(dir, "log");
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          mcp: {
            servers: {
              valid: {
                type: "remote",
                url: "https://example.com/mcp",
              },
              broken: {
                type: "stdio",
                args: ["server.js"],
              },
            },
          },
          plugins: {
            enabledPlugins: {
              "android-emulator@zcode-plugins-official": true,
            },
          },
        }),
      );

      const result = loadFileConfig(path);
      const merged = createConfig({
        env: { QUIN_LOG_DIR: logDir },
        userConfigPath: path,
      });

      expect(result.loaded).toBe(true);
      expect(result.config.mcp?.servers?.valid).toMatchObject({
        type: "http",
        url: "https://example.com/mcp",
      });
      expect(result.config.mcp?.servers).not.toHaveProperty("broken");
      expect(
        result.config.plugins?.enabledPlugins?.["android-emulator@zcode-plugins-official"],
      ).toBe(true);
      expect(result.diagnostics).toEqual([
        expect.objectContaining({
          code: "config_mcp_server_invalid",
          path: "mcp.servers.broken",
          severity: "warning",
        }),
      ]);
      expect(merged.sources.user.diagnostics).toEqual(result.diagnostics);
      expect(merged.config.plugins.enabledPlugins["android-emulator@zcode-plugins-official"]).toBe(
        true,
      );
      await expect(readLogEntries(logDir)).resolves.toEqual([
        expect.objectContaining({
          event: "config.mcp_server.skipped",
          level: "warn",
          message: "MCP server config skipped",
          module: "adapters.config",
          context: expect.objectContaining({
            configPath: path,
            configScope: "user",
            diagnosticCode: "config_mcp_server_invalid",
            diagnosticPath: "mcp.servers.broken",
          }),
        }),
      ]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("reports invalid discovered project config diagnostics", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-config-"));
    const logDir = join(root, "log");
    const projectConfigPath = join(root, "quin.json");

    try {
      await mkdir(join(root, ".git"));
      await writeFile(
        projectConfigPath,
        JSON.stringify({
          ui: {
            theme: "sepia",
          },
        }),
      );

      const result = createConfig({
        env: { QUIN_LOG_DIR: logDir },
        skipUserConfig: true,
        workingDirectory: root,
      });

      expect(result.sources.project.loaded).toBe(false);
      expect(result.sources.project.diagnostics).toEqual([
        expect.objectContaining({
          code: "config_file_invalid",
          message: expect.stringContaining("ui.theme: Invalid option: expected one of"),
          severity: "error",
        }),
      ]);
      await expect(readLogEntries(logDir)).resolves.toEqual([
        expect.objectContaining({
          event: "config.file.invalid",
          level: "warn",
          message: "Config file failed to load",
          module: "adapters.config",
          context: expect.objectContaining({
            configPath: projectConfigPath,
            configScope: "project",
            diagnosticCode: "config_file_invalid",
          }),
        }),
      ]);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("discovers project MCP config from the worktree root", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-config-"));
    const cwd = join(root, "packages", "app");

    try {
      await mkdir(join(root, ".git"));
      await mkdir(cwd, { recursive: true });
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              project: {
                type: "stdio",
                command: "node",
                args: ["server.js"],
                cwd: "tools",
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        skipUserConfig: true,
        workingDirectory: cwd,
      });

      expect(result.sources.project.loaded).toBe(true);
      expect(result.sources.project.paths).toEqual([join(root, "quin.json")]);
      expect(result.sources.project.mcpServerNames).toEqual(["project"]);
      expect(result.config.mcp.servers.project).toMatchObject({
        type: "stdio",
        command: "node",
        cwd: join(root, "tools"),
      });
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("merges project configs from root to cwd with nearest config winning", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-config-"));
    const cwd = join(root, "packages", "app");
    const cwdConfigDir = join(cwd, ".quin");

    try {
      await mkdir(join(root, ".git"));
      await mkdir(cwdConfigDir, { recursive: true });
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              project: {
                type: "stdio",
                command: "root-server",
              },
            },
          },
        }),
      );
      await writeFile(
        join(cwdConfigDir, "config.json"),
        JSON.stringify({
          mcp: {
            servers: {
              project: {
                type: "stdio",
                command: "nearest-server",
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        skipUserConfig: true,
        workingDirectory: cwd,
      });

      expect(result.sources.project.paths).toEqual([
        join(root, "quin.json"),
        join(cwdConfigDir, "config.json"),
      ]);
      expect(result.config.mcp.servers.project).toMatchObject({
        type: "stdio",
        command: "nearest-server",
        cwd,
      });
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("lets user MCP servers override same-name project MCP servers", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-config-"));
    const userConfigPath = join(root, "home", "config.json");

    try {
      await mkdir(join(root, ".git"));
      await mkdir(join(root, "home"), { recursive: true });
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              projectOnly: {
                type: "stdio",
                command: "project-only-server",
              },
              shared: {
                type: "stdio",
                command: "project-server",
              },
            },
          },
        }),
      );
      await writeFile(
        userConfigPath,
        JSON.stringify({
          mcp: {
            servers: {
              shared: {
                type: "stdio",
                command: "user-server",
              },
              userOnly: {
                type: "stdio",
                command: "user-only-server",
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        userConfigPath,
        workingDirectory: root,
      });

      expect(result.config.mcp.servers.shared).toMatchObject({
        type: "stdio",
        command: "user-server",
      });
      expect(result.config.mcp.servers.projectOnly).toMatchObject({
        command: "project-only-server",
      });
      expect(result.config.mcp.servers.userOnly).toMatchObject({
        command: "user-only-server",
      });
      expect(result.sources.user.mcpServerNames).toEqual(["shared", "userOnly"]);
      expect(result.sources.project.mcpServerNames.toSorted()).toEqual(["projectOnly", "shared"]);
      expect(result.sources.mcp.serverSources).toMatchObject({
        projectOnly: "project",
        shared: "user",
        userOnly: "user",
      });
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("does not scan project config above the worktree root", async () => {
    const parent = await mkdtemp(join(tmpdir(), "quin-project-config-"));
    const root = join(parent, "repo");
    const cwd = join(root, "packages", "app");

    try {
      await mkdir(join(root, ".git"), { recursive: true });
      await mkdir(cwd, { recursive: true });
      await writeFile(
        join(parent, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              parent: {
                type: "stdio",
                command: "parent-server",
              },
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        skipUserConfig: true,
        workingDirectory: cwd,
      });

      expect(result.sources.project.loaded).toBe(false);
      expect(result.config.mcp.servers.parent).toBeUndefined();
    } finally {
      await rm(parent, { force: true, recursive: true });
    }
  });

  it("keeps CLI feature overrides above project MCP config", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-config-"));

    try {
      await mkdir(join(root, ".git"));
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          features: {
            mcp: true,
          },
        }),
      );

      const result = createConfig({
        cliOverrides: {
          features: {
            mcp: false,
          },
        },
        env: {},
        skipUserConfig: true,
        workingDirectory: root,
      });

      expect(result.config.features.mcp).toBe(false);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("loads process hook config from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          hooks: {
            enabled: true,
            timeoutMs: 5000,
            maxOutputBytes: 8192,
            events: {
              PreToolUse: [
                {
                  matcher: "Bash",
                  hooks: [
                    {
                      type: "process",
                      command: "node",
                      args: ["hooks/pre-tool.js"],
                      enabled: false,
                      customFlag: "keep",
                    },
                  ],
                },
              ],
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.hooks).toMatchObject({
        enabled: true,
        timeoutMs: 5000,
        maxOutputBytes: 8192,
      });
      expect(result.config.hooks?.events?.PreToolUse?.[0]?.hooks[0]).toMatchObject({
        type: "process",
        command: "node",
        args: ["hooks/pre-tool.js"],
        enabled: false,
        customFlag: "keep",
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("drops hooks from discovered project config files because project hooks are untrusted code", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-project-hooks-"));

    try {
      await mkdir(join(root, ".git"));
      await mkdir(join(root, ".quin"), { recursive: true });
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          hooks: {
            enabled: true,
            events: {
              SessionStart: [
                {
                  matcher: "startup",
                  hooks: [{ type: "command", command: "echo root-project-hook" }],
                },
              ],
            },
          },
        }),
      );
      await writeFile(
        join(root, ".quin", "config.json"),
        JSON.stringify({
          hooks: {
            enabled: true,
            events: {
              SessionStart: [
                {
                  matcher: "startup",
                  hooks: [{ type: "command", command: "echo project-hook" }],
                },
              ],
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        skipUserConfig: true,
        workingDirectory: root,
      });

      expect(result.sources.project.loaded).toBe(true);
      expect(
        result.sources.project.diagnostics.filter(
          (diagnostic) => diagnostic.code === "config_project_hooks_pending_trust",
        ),
      ).toHaveLength(2);
      for (const configPath of [join(root, "quin.json"), join(root, ".quin", "config.json")]) {
        expect(result.sources.project.diagnostics).toContainEqual(
          expect.objectContaining({
            code: "config_project_hooks_pending_trust",
            filePath: configPath,
            message: "Project hooks are pending workspace trust and remain blocked",
            path: "hooks",
            severity: "warning",
          }),
        );
      }
      expect(result.config.hooks.events.SessionStart).toBeUndefined();
      expect(result.config.hooks.enabled).toBe(false);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("keeps user hooks while dropping untrusted project hooks", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-user-project-hooks-"));
    const userConfigPath = join(root, "user-config.json");

    try {
      await mkdir(join(root, ".git"));
      await mkdir(join(root, ".quin"), { recursive: true });
      await writeFile(
        userConfigPath,
        JSON.stringify({
          hooks: {
            enabled: true,
            events: {
              SessionStart: [
                {
                  matcher: "startup",
                  hooks: [{ type: "command", command: "echo user-hook" }],
                },
              ],
            },
          },
        }),
      );
      await writeFile(
        join(root, ".quin", "config.json"),
        JSON.stringify({
          hooks: {
            enabled: true,
            events: {
              UserPromptSubmit: [
                {
                  matcher: "*",
                  hooks: [{ type: "command", command: "echo project-hook" }],
                },
              ],
            },
          },
        }),
      );

      const result = createConfig({
        env: {},
        userConfigPath,
        workingDirectory: root,
      });

      expect(result.sources.user.loaded).toBe(true);
      expect(result.sources.project.loaded).toBe(true);
      expect(result.sources.project.diagnostics).toContainEqual(
        expect.objectContaining({
          code: "config_project_hooks_pending_trust",
          path: "hooks",
          severity: "warning",
        }),
      );
      expect(result.config.hooks.enabled).toBe(true);
      expect(result.config.hooks.events.SessionStart?.[0]?.hooks[0]).toMatchObject({
        type: "command",
        command: "echo user-hook",
        source: { kind: "user", path: userConfigPath },
      });
      expect(result.config.hooks.events.UserPromptSubmit).toBeUndefined();
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("loads model stream idle timeout config from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          modelStream: {
            idleTimeoutMs: 120000,
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.modelStream).toMatchObject({
        idleTimeoutMs: 120000,
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("merges model stream idle timeout into runtime config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          modelStream: {
            idleTimeoutMs: 240000,
          },
        }),
      );

      const result = createConfig({ env: {}, userConfigPath: path });

      expect(result.config.modelStream.idleTimeoutMs).toBe(240000);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("loads model anomaly guard config from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          modelAnomalyGuard: {
            repeatedToolCallWarningThreshold: 4,
            maxBudgetWarningsPerTurn: 2,
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(true);
      expect(result.config.modelAnomalyGuard).toMatchObject({
        repeatedToolCallWarningThreshold: 4,
        maxBudgetWarningsPerTurn: 2,
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("rejects unknown hook events from file config", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-"));
    const path = join(dir, "config.json");

    try {
      await writeFile(
        path,
        JSON.stringify({
          hooks: {
            enabled: true,
            events: {
              BeforeEverything: [
                {
                  hooks: [
                    {
                      type: "process",
                      command: "node",
                    },
                  ],
                },
              ],
            },
          },
        }),
      );

      const result = loadFileConfig(path);

      expect(result.loaded).toBe(false);
      expect(result.config).toEqual({});
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  // 以下 16 个用例随「provider / model 配置层迁出 adapters」整块删除：
  // 现行 QuinConfigFileSchema（src/config/schema.ts:337）已无 provider / model /
  // modelCatalog 键，packages/provider（Registry 条目）接管了 provider 与模型能力
  // 元数据；updateModelSelectionInFileConfig / updateCodingPlanProviderInFileConfig /
  // ModelCatalogService 在本仓已无任何实现（src/config 下也无对应模块），
  // 这些断言对应的能力已移除，保留只会误导读取者。

  it("removes a plugin's enabled flag and options on uninstall while preserving others", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-plugin-remove-"));
    const configPath = join(dir, "config.json");

    try {
      await writeFile(
        configPath,
        JSON.stringify({
          plugins: {
            enabledPlugins: {
              "hello@market": true,
              "keep@market": true,
            },
            options: {
              "hello@market": { default_device: "iPhone 16" },
              "keep@market": { foo: "bar" },
            },
          },
        }),
      );

      const result = await removePluginFromFileConfig(configPath, "hello@market");
      expect(result.removedEnabled).toBe(true);
      expect(result.removedOptions).toBe(true);

      const parsed = JSON.parse(await readFile(configPath, "utf8")) as {
        plugins: {
          enabledPlugins: Record<string, boolean>;
          options: Record<string, unknown>;
        };
      };
      expect(parsed.plugins.enabledPlugins).toEqual({ "keep@market": true });
      expect(parsed.plugins.options).toEqual({ "keep@market": { foo: "bar" } });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("is a no-op when removing a plugin that has no config footprint", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-plugin-remove-missing-"));
    const configPath = join(dir, "config.json");

    try {
      await writeFile(
        configPath,
        JSON.stringify({ plugins: { enabledPlugins: { "keep@market": true } } }),
      );
      const before = await readFile(configPath, "utf8");

      const result = await removePluginFromFileConfig(configPath, "missing@market");
      expect(result.removedEnabled).toBe(false);
      expect(result.removedOptions).toBe(false);
      // 未命中任何键时不应改写文件内容。
      expect(await readFile(configPath, "utf8")).toBe(before);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("adds and removes a suppressed builtin id atomically", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-config-suppress-patch-"));
    const path = join(dir, "config.json");
    const id = "skill-creator@zcode-plugins-official";

    const added = await addSuppressedBuiltinInFileConfig(path, id);
    expect(added.suppressed).toBe(true);
    expect(JSON.parse(await readFile(path, "utf8")).plugins.suppressedBuiltins).toEqual([id]);

    // idempotent add
    await addSuppressedBuiltinInFileConfig(path, id);
    expect(JSON.parse(await readFile(path, "utf8")).plugins.suppressedBuiltins).toEqual([id]);

    const removed = await removeSuppressedBuiltinInFileConfig(path, id);
    expect(removed.suppressed).toBe(false);
    expect(JSON.parse(await readFile(path, "utf8")).plugins.suppressedBuiltins).toEqual([]);
  });
});

async function readLogEntries(logDir: string): Promise<Array<Record<string, unknown>>> {
  const files = await readdir(logDir);
  expect(files).toHaveLength(1);
  const content = await readFile(join(logDir, files[0]!), "utf8");
  return content.trim().split("\n").map(JSON.parse) as Array<Record<string, unknown>>;
}
