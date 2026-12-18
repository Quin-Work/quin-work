import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import {
  resolveBigModelApiOrigin,
  resolveRuntimeQuinEndpointOrigin,
} from "../shared/src/quinEndpoint.js";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const REPO_ROOT = resolve(HERE, "../..");
const { version } = JSON.parse(readFileSync(resolve(REPO_ROOT, "package.json"), "utf8"));

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, REPO_ROOT, ""), ...process.env };
  const quinEnv = env.QUIN_ENV?.trim().toLowerCase() === "production" ? "production" : "test";
  const endpointEnv = { ...env, QUIN_ENV: quinEnv };
  const endpointOrigin = resolveRuntimeQuinEndpointOrigin(endpointEnv);
  // Zai 官方 OAuth 已按产品决定整体移除（Quin 不做官方账号登录），
  // 分享页不再注入 VITE_ZAI_OAUTH_* 两个变量。
  // BigModel 授权入口必须跟随 QUIN_ENV，否则测试环境会把测试账号带到生产授权页。
  const bigmodelOAuthOrigin = resolveBigModelApiOrigin(endpointEnv);

  return {
    root: resolve(HERE),
    base: "/cn/share/",
    // Share 复用 Web 的 material-icons 素材，但不复制完整 Web 源码/依赖。
    // 这样 dev:web-share 与 Docker 生产构建都从同一份 public 资源读取图标。
    publicDir: resolve(REPO_ROOT, "packages/web/public"),
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        { find: "@", replacement: resolve(REPO_ROOT, "packages/ui/src") },
        // 字符串别名会做前缀匹配：以前 `@quin/shared` → `src/index.ts`，子路径
        // `@quin/shared/quin-protocol-v4` 会被拼成 `src/index.ts/quin-protocol-v4` 直接 UNLOADABLE_DEPENDENCY。
        // 这里只精确匹配根入口；子路径（quin-protocol-v4、test-ids 等）走 package.json exports。
        {
          find: /^@quin\/shared$/,
          replacement: resolve(REPO_ROOT, "packages/shared/src/index.ts"),
        },
        // Share 镜像不安装 @quin/ui（它会带入 services/rpc 闭包），子路径导入必须显式指向源码。
        {
          find: "@quin/ui/useTheme",
          replacement: resolve(REPO_ROOT, "packages/ui/src/useTheme.ts"),
        },
        {
          find: "@quin/ui/conversation-share-readonly",
          replacement: resolve(REPO_ROOT, "packages/share-ui/src/index.ts"),
        },
        // 登录卡片要用 provider 图标（svg 走 @ -> packages/ui/src 别名解析）。
        // 该模块只依赖 shared/lucide/cn，不会把 services/rpc 闭包带进 share 镜像。
        {
          find: "@quin/ui/oauth-provider-icon",
          replacement: resolve(REPO_ROOT, "packages/ui/src/lib/oauthProviderIcon.tsx"),
        },
      ],
    },
    define: {
      __QUIN_VERSION__: JSON.stringify(version),
      __QUIN_COMMIT__: JSON.stringify(env.QUIN_COMMIT || "unknown"),
      __QUIN_ENV__: JSON.stringify(quinEnv),
      "import.meta.env.VITE_QUIN_BASE_URL": JSON.stringify(endpointOrigin),
      "import.meta.env.VITE_QUIN_ENDPOINT_ORIGIN": JSON.stringify(endpointOrigin),
      "import.meta.env.VITE_BIGMODEL_OAUTH_ORIGIN": JSON.stringify(bigmodelOAuthOrigin),
    },
    build: {
      outDir: resolve(REPO_ROOT, "packages/web-share/dist"),
      emptyOutDir: true,
      sourcemap: mode === "production" ? "hidden" : true,
    },
  };
});
