# Luan Work Endpoint Switching

Luan Work runtime endpoints are derived from a single origin. Production uses
`https://www.luanwork.com`; local development uses `https://www.luanwork.com`
through `.env.development`.

The shared resolver exposes these derived URLs:

- API base: `/api/v1`
- Luan Work Plan OpenAI base: `/api/v1/luan-plan`
- mobile remote entry: `/remote`
- web remote OAuth callback: `/web-remote/callback`
- relay WebSocket: `/ws`, with `https -> wss` and `http -> ws`

`LUAN_BASE_URL` is the canonical env variable for the origin. Production builds still ignore
settings overrides; the resolver uses `LUAN_BASE_URL` when present, otherwise falls back to
`https://www.luanwork.com`. This prevents a stale local setting from moving release builds to a test or
custom endpoint, while keeping release/test deploy targets explicit in env files.

In non-production desktop builds, the Help menu contains `Luan Work Endpoint` with these actions:

- `Production (default)` stores the production origin explicitly.
- `Test` stores `https://www.luanwork.com`.
- `Custom...` accepts an `http` or `https` origin and normalizes it to `URL.origin`.
- `Reset to Default` clears the override and returns to the env/default origin.

The setting is stored as `luanEndpointOrigin` in app settings and only acts as a non-production
temporary override above `LUAN_BASE_URL`. Changing it rebuilds the menu and stops active web remote
runtimes so the next connection uses the new relay and remote URL. Existing
HTTP requests are not cancelled; later requests are rewritten by `NodeApiClient` from the production
origin to the active origin, while unrelated domains such as `cdn.luan-ai.com` and
`feedback.example.invalid` are left untouched. Provider API domains are resolved by their own
environment rules; for example BigModel API requests use `https://bigmodel.cn` when
`LUAN_ENV=test` and `https://bigmodel.cn` in production.

For Web dev server, desktop host services, scripts, and CLI testing, set `LUAN_BASE_URL`, for
example:

```bash
LUAN_BASE_URL=https://www.luanwork.com pnpm --filter @luan/web dev
LUAN_BASE_URL=http://localhost:3030 luan auth login
```

`LUAN_ENDPOINT_ORIGIN` is still read as a compatibility fallback, but new configs should use
`LUAN_BASE_URL`.

Android release builds only allow `https://www.luanwork.com/remote`. Debug builds additionally allow
`https://www.luanwork.com/remote` and the existing local/LAN development hosts.
