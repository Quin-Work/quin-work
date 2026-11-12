import { resolve } from "node:path";
import { createServer } from "vite";

// 手机端 e2e 夹具的 Web 前端（对应上游 e2e-mobile-web-server.mjs）。
// Quin 桌面 e2e 用例通过 `QUIN_E2E_MOBILE_WEB_ORIGIN` 指向这里；不传则默认 http://127.0.0.1:5173。
// 用法：node packages/desktop/scripts/e2e-mobile-web-server.mjs [port|0]
//   port = "0" 表示独立夹具：从 5174 起让 Vite 自行绑定空闲端口（Vite 把 0 当作默认端口）。
const webRoot = resolve(import.meta.dirname, "../../web");
const requestedPort = process.argv[2] || "5173";

const server = await createServer({
  root: webRoot,
  configFile: resolve(webRoot, "vite.config.ts"),
  server: {
    host: "127.0.0.1",
    port: requestedPort === "0" ? 5174 : Number(requestedPort),
    strictPort: requestedPort !== "0",
  },
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await server.close();
    process.exit(0);
  });
}

await server.listen();
server.printUrls();
