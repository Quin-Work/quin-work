import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";
import { chromiumLaunchOptions, warmUpFixture } from "../chromiumResolver.mjs";

const root = fileURLToPath(new URL("../../../../../../", import.meta.url));
const entry =
  "/packages/ui/test/browser/manual-review/pending/provider-family-responsive.fixture.tsx";
let server;
let browser;
let origin;

before(async () => {
  server = await createServer({
    root,
    configFile: false,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "responsive-fixture",
        configureServer(vite) {
          vite.middlewares.use(async (req, res, next) => {
            if (!req.url?.startsWith("/fixture?")) return next();
            res.setHeader("Content-Type", "text/html");
            res.end(
              await vite.transformIndexHtml(
                req.url,
                `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div id="root"></div><script type="module" src="${entry}"></script></body></html>`,
              ),
            );
          });
        },
      },
    ],
    resolve: { alias: { "@": `${root}packages/ui/src` } },
    optimizeDeps: { entries: [entry.slice(1)] },
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  origin = server.resolvedUrls.local[0];
  browser = await chromium.launch(chromiumLaunchOptions());
  await warmUpFixture(browser, origin);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

for (const width of [320, 390, 430, 650, 1200]) {
  for (const locale of ["en-US", "zh-CN"]) {
    for (const theme of ["light", "dark"]) {
      test(`连接方式布局与交互 ${width}/${locale}/${theme}`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 800 } });
        page.setDefaultTimeout(10_000);
        page.on("pageerror", (error) => console.error(error));
        try {
          for (const panel of width === 1200 ? [430, 1000] : [width]) {
            for (const name of [
              "北京智谱华章科技股份有限公司",
              "研发",
              "International Research and Development Team",
              "InternationalResearchAndDevelopmentOrganization".repeat(3),
            ]) {
              const query = new URLSearchParams({ locale, theme, name, panel: String(panel) });
              await page.goto(`${origin}fixture?${query}`);
              const trigger = page.getByRole("combobox");
              await trigger.waitFor();
              assert.equal(
                await page.getByTestId("model-provider-start-plan-switch-prefix").count(),
                0,
                "不再独立显示 Switch to",
              );
              await page.evaluate(() => document.fonts.ready);
              const geometry = await trigger.evaluate((el) => {
                const rect = el.getBoundingClientRect();
                const panelRect = document
                  .querySelector('[data-testid="panel"]')
                  .getBoundingClientRect();
                const arrow = el.querySelector("svg").getBoundingClientRect();
                const panelStyle = getComputedStyle(
                  document.querySelector('[data-testid="panel"]'),
                );
                const heading = document.querySelector("h3").parentElement.getBoundingClientRect();
                const controls = el.parentElement.getBoundingClientRect();
                const value = el.querySelector('[data-slot="select-value"]');
                return {
                  left: rect.left,
                  right: rect.right,
                  top: rect.top,
                  bottom: rect.bottom,
                  panelRight: panelRect.right,
                  controlWidth: rect.width,
                  controlsWidth: controls.width,
                  headingWidth: heading.width,
                  headingTop: heading.top,
                  headingBottom: heading.bottom,
                  controlsTop: controls.top,
                  controlsBottom: controls.bottom,
                  availableWidth:
                    panelRect.width -
                    parseFloat(panelStyle.paddingLeft) -
                    parseFloat(panelStyle.paddingRight),
                  arrowRight: arrow.right,
                  arrowLeft: arrow.left,
                  textOverflow: getComputedStyle(value.firstElementChild ?? value).textOverflow,
                  textWidth: (value.firstElementChild ?? value).clientWidth,
                  fullTextWidth: (value.firstElementChild ?? value).scrollWidth,
                  chromeWidth: rect.width - value.getBoundingClientRect().width,
                  scrollWidth: document.documentElement.scrollWidth,
                };
              });
              console.log(JSON.stringify({ width, panel, locale, theme, geometry }));
              assert.ok(geometry.right <= geometry.panelRight, "选择框超出面板");
              assert.ok(geometry.scrollWidth <= width, "页面横向溢出");
              assert.ok(
                geometry.arrowRight <= geometry.right && geometry.arrowLeft >= geometry.left,
                "箭头被裁切",
              );
              // 基础 Select 现在用 line-clamp-1 截断（clip 语义，不再画省略号），
              // 所以这里钉「值不会撑破触发器」这一可观察结果，而不是具体的 text-overflow 值。
              assert.ok(
                geometry.textWidth <= geometry.controlWidth,
                "下拉值比触发器还宽，说明没有真正截断",
              );
              if (geometry.availableWidth >= geometry.headingWidth + 256 + 8) {
                assert.ok(
                  geometry.controlsTop < geometry.headingBottom &&
                    geometry.controlsBottom > geometry.headingTop,
                  "标题右侧有空间时操作区必须同行，不能因团队全称过长而整组换行",
                );
              }
              if (panel === 1000 && name === "International Research and Development Team") {
                assert.ok(
                  geometry.fullTextWidth <= geometry.textWidth + 1,
                  "宽屏有空间时应显示全称，不受 288px 上限截断",
                );
              }
              if (name === "研发") assert.ok(geometry.controlWidth < 100, "短名称不拉满成空白长框");

              if (
                process.env.RESPONSIVE_SCREENSHOT_PATH &&
                width === Number(process.env.RESPONSIVE_SCREENSHOT_WIDTH ?? 390) &&
                locale === "en-US" &&
                theme === "dark" &&
                name === (process.env.RESPONSIVE_SCREENSHOT_NAME ?? "北京智谱华章科技股份有限公司")
              ) {
                await page.screenshot({
                  path: process.env.RESPONSIVE_SCREENSHOT_PATH,
                  clip: await page.getByTestId("panel").boundingBox(),
                });
              }
              await trigger.click();
              const team = page.getByRole("option", { name, exact: true });
              await team.waitFor();
              const menu = await page.getByRole("listbox").boundingBox();
              assert.ok(menu.x >= 0 && menu.x + menu.width <= width + 1, "菜单超出视口");
              assert.ok(
                await team.evaluate((el) => el.scrollWidth <= el.clientWidth),
                "菜单全称被截断",
              );
              // 体验套餐（Start Plan）由独立入口进入，不再出现在「连接方式」下拉里，
              // 所以这里只验证团队条目的选中回写。
              await team.click();
              assert.equal(await page.getByTestId("selected").textContent(), "team");
            }
          }
        } finally {
          await page.close();
        }
      });
    }
  }
}
