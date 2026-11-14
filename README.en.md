# Quin Work

<div align="center">
  <img src="public/logo/icons/1024x1024.png" alt="Quin Work" width="128" height="128" />
</div>
<p align="center">
  <strong>Seek wisdom, empower team collaboration</strong><br />
  囊藏万卷，求索知章
</p>
<p align="center">
  <a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=47ag983c-8fcb-4d6d-814b-5395193a712c&amp;qr_code=true">Feishu community</a> ·
  <a href="https://discord.gg/z9aBcQXZQ3">Discord</a>
</p>
<p align="center">
  <a href="README.md">简体中文</a> | English
</p>

Quin Work is an AI coding workspace with desktop, browser, and terminal interfaces. This repository contains the clients, backend services, shared UI, and Agent CLI and runtime source code.

| Interface                        | Purpose                                                                                   | Development command           |
| -------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------- |
| Desktop                          | Electron desktop application                                                              | `pnpm dev:desktop`            |
| Web / Quin Work CLI distribution | Terminal and browser workspace; packages the TUI, Web client, backend, and Agent together | `pnpm dev:web`                |
| Agent CLI                        | The `quin` terminal interface, which also provides the Agent runtime for Desktop and Web  | `pnpm --filter @quin/cli dev` |

## Feature overview

| Area | Capabilities |
| --- | --- |
| Workspace | Conversation workspace (draft / queue / goal), task list and grouping, command center, terminal, embedded browser, file tree and Git panel |
| Agent | Providers and model routing, plugins (including UI Plugins), MCP, skills, slash commands, hooks, subagents, dynamic workflows, automations and scheduled tasks |
| Remote and collaboration | SSH / WSL remote workspaces, remote device management, mobile remote control (LAN QR pairing + Bot Channel), conversation sharing, collaborator presence |
| Data | Data sync (skills / MCP / plugins / subagents / commands / hooks pushed per device), usage stats, data import, archive management |
| Teams and self-hosting | Teams and members, self-hosted instance setup, OIDC SSO, SCIM directory sync, MDM managed policy, audit |
| Personalization | Voice (transcription / speech / global hotkey), skins and glow effects, desktop pet, reply style and persona |
| Knowledge | Library, whiteboard / board, PDF and presentation plugins |

For a feature-level comparison with upstream ZCode — what Quin added, what is not migrated yet, and
which defaults are stricter — see [docs/quin-vs-zcode.md](docs/quin-vs-zcode.md).

## Updates

- 2026-11-14: v1.0.0. Completed the main v3.17.2 migration from upstream ZCode (v4 gateway,
  session lifecycle, data sync); consolidated all remote-sync entry points onto the data-sync dialog;
  moved mobile remote control to LAN pairing and fixed its startup crash; migrated
  workspace-config-catalog / settings-scope / project-workflow / conversation-share-interaction
  modules and replaced the conversation-share interaction with the upstream implementation;
  fixed the conversation title staying empty while the session runtime is not ready; added the
  feature overview and the upstream comparison ([docs/quin-vs-zcode.md](docs/quin-vs-zcode.md)).
- 2026-10-10: Updated to Quin Work v3.15.1.
- 2026-9-23: Updated to Quin Work v3.14.3.

## Setup

Install Git, Node.js **24.14.0**, and pnpm **10.33.2**. [mise.toml](mise.toml) is the source of truth for tool versions. Run all development and packaging commands below from the repository root.

```bash
pnpm bootstrap
```

`pnpm bootstrap` installs workspace dependencies, prepares local desktop runtime assets, and runs `build:bootstrap`.

The Agent CLI and runtime source code lives in [apps/quin-cli/](apps/quin-cli/) as a regular directory included when you clone this repository. No separate checkout or Git submodule initialization is required.

Additional setup and build commands:

| Command                        | Purpose                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                 | Install dependencies                                                                                                                |
| `pnpm prepare:desktop-runtime` | Prepare desktop runtime assets, including remote assets by default                                                                  |
| `pnpm prepare:remote-assets`   | Prepare remote runtime assets separately                                                                                            |
| `pnpm bootstrap:with-remote`   | Set up dependencies and local and remote assets, then build the relevant packages sequentially; skip the desktop application bundle |
| `pnpm build`                   | Recursively run each workspace package's build script, including its asset preparation steps                                        |

The default `bootstrap` skips remote asset preparation and is suitable for local desktop development. Run the corresponding preparation command when working with remote workspaces or validating remote distribution assets.

## Development and Usage

### Desktop

```bash
pnpm dev:desktop

# Use the test environment
pnpm dev:desktop:test
```

`pnpm dev:desktop` defaults to `pnpm dev:desktop:prod` and uses production service configuration. The startup script prepares local runtime assets, builds the desktop Agent, then starts Electron and source watchers.

Set `QUIN_DATA_BASE_DIR` to use a separate development data directory. For example, on macOS / Linux:

```bash
QUIN_DATA_BASE_DIR="$HOME/.quin-dev-home" pnpm dev:desktop:test
```

### Web Development

Use development mode when editing Web or backend source code:

```bash
pnpm dev:web

# Set the backend workspace (macOS / Linux)
QUIN_SERVER_WORKSPACE=/path/to/project pnpm dev:web
```

This starts both the Web development server (default: `http://localhost:5173`) and the backend (default: `http://localhost:3030`). Open the Web development server in your browser. `/ws` and general `/api` requests are proxied to the local backend; `/api/v1/oauth/token` is proxied separately to the configured product service.

After changing Agent source code, run `pnpm --filter @quin/cli... build` and restart the service. To validate the complete distribution, extract and run it as described under Packaging → Quin Work CLI distribution below.

### Quin Work CLI distribution

The command-line distribution includes the TUI, Web client, and Agent behind one `quin` command. With no arguments it starts the TUI; a leading `--web` starts Web mode; all other arguments go to the existing Agent CLI. Both modes run locally without Electron.

```bash
# Start the terminal UI by default
quin

# Start the Web interface
quin --web

# Set the project and port without opening a browser automatically
quin --web --workspace /path/to/project --port 3030 --no-open

# Show CLI or Web options
quin --help
quin --web --help
```

In Web mode, it uses the current directory as the workspace, listens on `127.0.0.1` without token authentication by default, selects an available port, and opens a browser. Use the URL printed in the terminal and press `Ctrl+C` to stop the service. For LAN access, use `--host 0.0.0.0`; listening on a non-local address generates an access token by default. Use the token-bearing URL printed in the terminal. Set a token with `--token`, or disable token authentication with `--no-token`.

When starting the general Web service's HTTP entry directly, configure API/WebSocket authentication with `QUIN_SERVER_AUTH_TOKEN`. When creating the service programmatically, use the `authToken` option.

**Native TLS termination**: set `QUIN_SERVER_TLS_CERT` and `QUIN_SERVER_TLS_KEY` (PEM file paths) and the Core listens with your certificate directly, with no reverse proxy required. **Both variables must be provided** — supplying only one fails startup, because silently ignoring it would leave you believing traffic is encrypted. Without them the server stays in plaintext (loopback and behind-a-proxy deployments are both legitimate); listening externally without TLS emits an explicit startup warning.

**Source identification behind a reverse proxy** (`X-Forwarded-For` / `X-Forwarded-Proto` are **not trusted by default**): forwarded headers are only read after you declare a trust relationship. Use `QUIN_SERVER_TRUSTED_PROXIES` to list the proxy addresses or CIDRs (comma-separated, e.g. `10.0.0.0/8,::1`), or `QUIN_SERVER_TRUSTED_PROXY_HOPS` to trust the N nearest hops (for load balancers whose addresses change). Both may be combined. **Without a declaration, per-source rate limiting degrades to a global limiter** rather than becoming a security hole; once declared, `X-Forwarded-For` is read right-to-left according to the hop count, so a client-supplied prefix is never believed. A malformed entry (such as `10.0.0.0/33`) fails startup instead of being silently ignored.

**Directory sync (SCIM 2.0)**: set `QUIN_SCIM_TOKEN` (**at least 24 characters** — generate one with `openssl rand -base64 32`; a shorter value fails startup) and the Core exposes user-provisioning endpoints under `/scim/v2` for directory systems such as Okta or Entra ID. This credential **must be kept separate from `QUIN_SERVER_AUTH_TOKEN`**: the latter is the server-wide break-glass credential (it can manage teams and export the audit log), while a SCIM token lives inside a third-party directory connector and only needs the account lifecycle. **When the variable is unset the whole endpoint group answers 503** — "not configured" never means "unauthenticated", so there is no anonymous account-creation surface. Supported endpoints: `GET|POST /scim/v2/Users`, `GET|PATCH|DELETE /scim/v2/Users/:id` and `GET /scim/v2/ServiceProviderConfig`. Filters accept only `userName eq "…"` (anything else returns 400 instead of being treated as "no filter", which would return every user and make the directory create duplicates), and `PATCH` accepts only `replace active`. **Deprovisioning (both `active: false` and `DELETE`) disables the account and immediately revokes all of its sessions** — accounts are never hard-deleted, because the audit log and past sessions need an owner — and every change is appended to the audit log with `scim-directory` as the actor.

**Single sign-on (SSO / OIDC)**: set `QUIN_OIDC_ISSUER` and `QUIN_OIDC_CLIENT_ID` and the Core exposes `/api/auth/oidc/start` and `/api/auth/oidc/callback` (authorization code + PKCE S256, with `/api/auth/oidc/status` reporting whether it is enabled). Optional: `QUIN_OIDC_CLIENT_SECRET` (confidential clients; without it the flow is a pure-PKCE public client), `QUIN_OIDC_SCOPES` (default `openid email profile`, must contain `openid`), `QUIN_OIDC_REDIRECT_URL` (**always set this behind a reverse proxy** — otherwise the callback URL is derived from the request origin) and `QUIN_OIDC_AUTO_PROVISION` (defaults to `true`: the first sign-in provisions an account, always with the `member` role and an unusable random local password). Configuring only one of the two required variables fails startup — silently skipping a half-configured provider makes the problem look like a frontend bug. Security posture: the issuer must be https (http is allowed only on loopback); only RS256/PS256/ES256 are accepted (`alg: none` and HS256 confusion are rejected) and keys come exclusively from the IdP's JWKS; `iss`, `aud` (plus `azp` for multi-audience tokens) and the one-time `nonce` are compared exactly; identities with an explicitly unverified email and **locally disabled accounts** can never sign in; on key rotation the JWKS is refreshed and verification retried once. The desktop/web sign-in entry is wired next — until then the endpoints above complete a full login on their own.

**Managed policy (MDM / enterprise constraints)**: drop a JSON file in the machine's managed location and it is enforced — **user configuration can only be stricter, never looser**. Default paths: `/etc/quin/managed-policy.json` on Linux, `/Library/Application Support/Quin/managed-policy.json` on macOS, `C:\ProgramData\Quin\managed-policy.json` on Windows; `QUIN_MANAGED_POLICY_FILE` overrides for containers and CI. Windows additionally supports the **registry carrier** `HKLM\SOFTWARE\Policies\Quin`: value names use PascalCase (`RequireSandbox`, `FallbackMode`, `DisallowedTools`, `HttpProxy`, …) and types may be `REG_DWORD` (switches), `REG_SZ` or `REG_EXPAND_SZ` (strings and comma-separated lists, the latter expanded from the environment). When both carriers exist the **file wins** and `quin doctor` marks the shadowed one. Supported keys: `requireSandbox`, `allowedPermissionModes` + `fallbackMode` (mode allowlist plus the fallback, always given together), `disallowedTools` (unioned with the user's list), `forbidAutoApproveHighRisk` / `forbidMediumRiskInAuto`, `disableMemory` / `disablePlugins` / `disableMcp`, and `httpProxy` / `caCertFile` (pin the egress path and trust anchor). **Unknown keys or value names, wrong types and self-contradictory combinations all fail startup** — silently ignoring a typo would let an administrator believe a constraint is in force. `quin doctor` reports which carrier the policy came from and which values it enforced (`managed policy: INVALID …` means the policy is broken, not absent); when the registry query fails it probes a key that always exists, so "no policy configured" is never confused with "reg.exe is unusable". **Native platform carriers** are generated with `quin policy templates --out <dir>`: `QuinWork.admx` plus `en-US`/`zh-CN` `QuinWork.adml` for Windows (built from the same value-name map as the reader, drop them into GPMC's `PolicyDefinitions`), and with `--from <policy.json>` also `QuinWork.mobileconfig` for macOS (a `com.apple.ManagedClient.preferences` payload that forces the policy into the `com.quinwork.Quin` preference domain; a profile enforces concrete values, so it insists on an explicit policy document). On macOS both the policy file and the managed preferences are read, and whichever exists is used.

See Packaging below for build instructions. `pnpm build:quin` only creates the distribution; it does not replace an existing `quin` on `PATH`. If the command still points to an older installation or another checkout, check it with `command -v quin` on macOS / Linux or `where.exe quin` on Windows.

### CLI Source Development

Use the source entry when developing the TUI or Agent:

```bash
pnpm --filter @quin/cli dev --help
pnpm --filter @quin/cli dev

# Build the CLI and its workspace dependencies
pnpm --filter @quin/cli... build
node apps/quin-cli/packages/cli/dist/quin.cjs --help
```

This entry runs the Agent CLI directly and does not handle the distribution's `--web` switch. Use `pnpm dev:web` for Web development, or the extracted `bin/quin.mjs` shown below to test the unified command.

### UI Plugin development

See the [UI Plugin guide](UI_PLUGIN.en.md) for the Excalidraw workflow, supported APIs, plugin installation and updates, and host debugging.

**Plugin PRs in `quin-plugins` must declare whether they affect a UI Plugin and list the plugin names in the PR template.** See the [required plugin-type declaration](UI_PLUGIN.en.md#declare-the-plugin-type-in-pull-requests).

## Configuration

The root [.env.example](.env.example) provides sample service URLs and build configuration. Copy it to `.env` as needed and place local overrides in `.env.local`. Select the Desktop development environment with `dev:desktop:test` or `dev:desktop:prod`.

| Setting                             | Purpose                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| `QUIN_DATA_BASE_DIR`                | Base directory for application data, stored under its `.quin/` subdirectory             |
| `QUIN_SERVER_WORKSPACE`             | Workspace path for the Web backend                                                      |
| `QUIN_BUILTIN_PROVIDER_CONFIG_FILE` | Path to a local provider configuration file; uses the built-in configuration when unset |
| `QUIN_DIST_BASE_URL`                | Download base URL used by the CLI distribution installer                                |

Runtime variables can be set explicitly in the environment of the startup command. See [config/README.md](config/README.md) for the default configuration shipped with the client.

## Packaging

See [third-party/README.md](third-party/README.md) for notice generation, distribution checks, and where the notices are included in each distribution.

### Desktop

```bash
pnpm bundle:desktop

# Set the target platform and CPU architecture
pnpm bundle:desktop -- --os win --arch x64

pnpm bundle:desktop -- --help
```

The default target is macOS arm64, and the default output directory is `packages/desktop/dist/`. `--os` accepts `mac`, `win`, or `linux`; `--arch` accepts `x64` or `arm64`. Packaging and signing require the tools and configuration for the target platform.

### Quin Work CLI distribution

Run `pnpm build:quin` to build the CLI/TUI, backend, and Web client, collect the TUI native libraries, workers, and runtime dependencies, then assemble the distribution. Running the distribution still requires Node.js; use the version specified in `mise.toml`.

Before packaging, set the download base URL with `QUIN_DIST_BASE_URL` in `.env`, `.env.local`, or the process environment, or pass it through `--base-url`. The URL below is a placeholder; replace it with your hosting URL when publishing:

```bash
pnpm build:quin --base-url https://downloads.example.com/quin/

# When QUIN_DIST_BASE_URL is already configured
pnpm build:quin

# Repackage existing Agent, backend, and Web build outputs
pnpm build:quin --skip-build

# Show options for the version, output directory, and more
pnpm build:quin --help
```

The version defaults to the root `package.json` version. Output is written to `dist/quin/`:

- `releases/<version>/quin-<version>.tar.gz`: runtime package.
- `releases/<version>/sha256.txt`: checksum file.
- `latest.json` and `install.sh`: version index and installer.

Upload the entire directory to the configured download base URL. The installer downloads the runtime package from that URL, installs it to `~/.quin/runtime` by default, and creates the `quin` command in `~/.local/bin`. Override these directories with `QUIN_DIST_HOME` and `QUIN_DIST_BIN_DIR`, respectively.

Existing Lite users should switch to the new build command, environment variables, and installer. Installation does not remove old Lite directories or migrate/delete session data.

To test a packaged build locally, extract and run it directly without uploading or installing it:

```bash
quin_version=$(node -p "require('./dist/quin/latest.json').version")
mkdir -p dist/quin/debug
tar -xzf "dist/quin/releases/$quin_version/quin-$quin_version.tar.gz" \
  -C dist/quin/debug
# Start the TUI by default
node dist/quin/debug/quin/bin/quin.mjs

# Start Web mode
node dist/quin/debug/quin/bin/quin.mjs --web \
  --workspace "$PWD" --port 3030 --no-open
```

Open `http://127.0.0.1:3030` to validate the complete flow, with one backend serving the Web pages and running the Agent. The port must be available; if `pnpm dev:web` is already running, choose another `--port`.

## Repository Structure

| Directory                                            | Responsibility                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `packages/desktop`                                   | Electron Main, Host, Renderer, and desktop packaging                                    |
| `packages/web`                                       | Web client                                                                              |
| `packages/server`                                    | HTTP / WebSocket services and remote connections                                        |
| `packages/quin-server-cli`                           | Standalone server startup and process management                                        |
| `packages/ui`                                        | Shared React components, hooks, and Zustand state                                       |
| `packages/services`                                  | Business services and persistence                                                       |
| `packages/shared`, `packages/rpc`, `packages/client` | Shared protocols and types, RPC framework, and Agent client SDK                         |
| `packages/provider`, `packages/provider-node`        | Common provider capabilities and Node implementations                                   |
| `apps/quin-cli`                                      | Agent CLI, TUI, runtime, and tools                                                      |
| `scripts`, `config`, `third-party`                   | Build and maintenance scripts, built-in configuration, and third-party notice materials |

## Project Notice

See [NOTICE.md](NOTICE.md) for feature and promotion scope, maintenance policy, execution and data risks, licensing, and third-party copyright information.
