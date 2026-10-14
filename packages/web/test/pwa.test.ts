import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

/**
 * Web PWA 的内容约束（PRD-Quin-Work.md FR-8 的 PWA 部分）。
 *
 * 为什么用测试而不是"肉眼看一眼装得上"：
 * - **图标尺寸必须是真的**：manifest 里写 `512x512` 而文件其实是 256 是常见错误，
 *   浏览器只会静默拒绝安装，用户看到的是"装不上"而没有任何解释。这里直接读 PNG 头核对；
 * - **SW 的边界必须可核**：不缓存 `/api/`、`/ws/` 是刻意的（缓存会话数据会让用户看到过期状态），
 *   这条约束一旦被后人删掉就是事故，所以钉在测试里；
 * - **注册必须只在生产构建**：开发态注册 SW 会让"改完刷新看不到新代码"，把排查方向带偏。
 */

const webRoot = resolve(import.meta.dirname, "..");
const publicRoot = resolve(webRoot, "public");

async function readPublic(name: string): Promise<string> {
  return readFile(resolve(publicRoot, name), "utf8");
}

/** 读 PNG 的 IHDR 宽高（不引任何图片库：只需要前 26 字节）。 */
async function readPngSize(name: string): Promise<{ height: number; width: number }> {
  const bytes = await readFile(resolve(publicRoot, name));
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", `${name} 不是 PNG`);
  return { height: bytes.readUInt32BE(20), width: bytes.readUInt32BE(16) };
}

/** 读 PNG 的颜色类型（IHDR 第 25 字节）：2 = 真彩无 alpha，6 = 真彩带 alpha。 */
async function readPngColorType(name: string): Promise<number> {
  const bytes = await readFile(resolve(publicRoot, name));
  return bytes[25] ?? -1;
}

test("manifest：可安装所需的字段齐全且自洽", async () => {
  const manifest = JSON.parse(await readPublic("manifest.webmanifest")) as Record<string, unknown>;
  for (const field of [
    "name",
    "short_name",
    "start_url",
    "display",
    "theme_color",
    "background_color",
  ]) {
    assert.ok(
      typeof manifest[field] === "string" && (manifest[field] as string).length > 0,
      `manifest 缺少 ${field}`,
    );
  }
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  // `display: browser` 等于没装成应用；只允许独立窗口类的值。
  assert.ok(["standalone", "minimal-ui", "fullscreen"].includes(manifest.display as string));
});

test("manifest 图标：声明尺寸与文件真实尺寸一致，且满足安装门槛（any ≥192 与 ≥512）", async () => {
  const manifest = JSON.parse(await readPublic("manifest.webmanifest")) as {
    icons: { purpose?: string; sizes: string; src: string; type: string }[];
  };
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  const declared: number[] = [];
  for (const icon of manifest.icons) {
    // 命名约定：`icon-<尺寸>.png` 或 `icon-maskable-<尺寸>.png`。
    assert.match(icon.src, /^\/icon-(?:maskable-)?\d+\.png$/u, `图标路径异常：${icon.src}`);
    assert.equal(icon.type, "image/png");
    const match = /^(\d+)x(\d+)$/u.exec(icon.sizes);
    assert.ok(match, `图标尺寸格式异常：${icon.sizes}`);
    const [width, height] = [Number(match![1]), Number(match![2])];
    const actual = await readPngSize(icon.src.replace(/^\//u, ""));
    assert.deepEqual(actual, { height, width }, `${icon.src} 的声明尺寸与文件不一致`);
    declared.push(width);
  }
  // Chrome 的可安装门槛：至少一个 ≥192 的 any 图标、一个 ≥512 的图标（缺了只会"静默装不上"）。
  assert.ok(
    manifest.icons.some((icon) => (icon.purpose ?? "any") === "any" && icon.sizes.startsWith("192x")),
    "至少要有一个 192x192 的 any 图标（Chrome 安装门槛）",
  );
  assert.ok(Math.max(...declared) >= 512, "至少要有一个 ≥512 的图标");
  assert.ok(
    declared.some((size) => size >= 256 && size < 512),
    "至少要有一个 ≥256 的图标",
  );
});

test("manifest 的 maskable 图标：存在且整块画布不透明（否则启动器遮罩下会露出底色）", async () => {
  const manifest = JSON.parse(await readPublic("manifest.webmanifest")) as {
    icons: { purpose?: string; sizes: string; src: string }[];
  };
  const maskable = manifest.icons.filter((icon) => (icon.purpose ?? "") === "maskable");
  assert.ok(maskable.length > 0, "必须提供 maskable 图标（Android 会用它裁圆形/圆角）");
  assert.ok(
    maskable.some((icon) => icon.sizes === "512x512"),
    "PRD 要求提供 512x512 的 maskable 图标",
  );

  for (const icon of maskable) {
    const colorType = await readPngColorType(icon.src.replace(/^\//u, ""));
    // 颜色类型 2 = 真彩无 alpha 通道，也就是"整块画布一定不透明"——这条能从文件头证明，
    // 不需要解像素。带 alpha 的 maskable 在部分启动器上会被垫上奇怪的底色。
    assert.equal(
      colorType,
      2,
      `${icon.src} 必须是压平过的无 alpha PNG（当前 colorType=${colorType}）`,
    );
  }
});

test("Service Worker：不缓存会话数据、只处理 GET 与同源、导航离线可回落", async () => {
  const sw = await readPublic("sw.js");
  assert.match(sw, /addEventListener\("install"/u);
  assert.match(sw, /addEventListener\("activate"/u);
  assert.match(sw, /addEventListener\("fetch"/u);
  // 边界：接口与实况通道必须直连网络。
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/u);
  assert.match(sw, /url\.pathname\.startsWith\("\/ws\/"\)/u);
  assert.match(sw, /request\.method !== "GET"/u);
  assert.match(sw, /url\.origin !== self\.location\.origin/u);
  // 离线导航要有可读的兜底页面，而不是让浏览器报错页。
  assert.match(sw, /request\.mode === "navigate"/u);
  assert.match(sw, /\/index\.html/u);
  assert.match(sw, /status: 503/u);
});

test("Service Worker：push 与 notificationclick 的行为边界", async () => {
  const sw = await readPublic("sw.js");
  // 载荷由浏览器代理解密后交进来；解析失败也必须出通知（静默失败会被当成 agent 挂了）。
  assert.match(sw, /addEventListener\("push"/u);
  assert.match(sw, /showNotification/u);
  assert.match(sw, /JSON\.parse\(text\)/u);
  assert.match(sw, /catch \{/u, "解析失败要有兜底分支");
  // 点击必须聚焦已有窗口（否则用户会面对两份状态），只在没有窗口时新开。
  assert.match(sw, /addEventListener\("notificationclick"/u);
  assert.match(sw, /clients\.matchAll\(\{ includeUncontrolled: true, type: "window" \}\)/u);
  assert.match(sw, /client\.focus\(\)/u);
  assert.match(sw, /self\.clients\.openWindow\(target\)/u);
  // 没处理的要说清楚，别假装处理了。
  assert.match(sw, /pushsubscriptionchange/u);
});

test("入口接线：index.html 引 manifest 与苹果图标；注册只在生产构建", async () => {
  const html = await readFile(resolve(webRoot, "index.html"), "utf8");
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/u);
  assert.match(html, /rel="apple-touch-icon" href="\/icon-256\.png"/u);
  assert.match(html, /name="apple-mobile-web-app-capable"/u);

  const pwa = await readFile(resolve(webRoot, "src/pwa.ts"), "utf8");
  assert.match(pwa, /import\.meta\.env\.PROD !== true/u, "开发态不得注册 SW");
  assert.match(pwa, /register\("\/sw\.js"\)/u);

  const main = await readFile(resolve(webRoot, "src/main.tsx"), "utf8");
  assert.match(main, /registerWebServiceWorker\(\)/u, "入口必须调用注册函数");
});
