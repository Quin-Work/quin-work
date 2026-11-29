import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";

// 手工回归前置：启动未登录的 Quin Work Dev，打开 BigModel 设置页；静态配置没有可用的 builtin/account 商品目录。
// 连接真实 App 验证完整 hook/RPC/渲染链路，不注入套餐数据或修改登录态。
test("未登录缺少静态套餐时隐藏购买横幅并保留外层卡片", async (t) => {
  // 手工回归前置：需要外部已运行的 Quin Work Dev 并开放 CDP 调试端口；
  // 没连上时跳过而不是失败，避免在无 GUI 环境里把「前置缺失」记成功能缺陷。
  let browser;
  try {
    browser = await chromium.connectOverCDP(
      process.env.QUIN_E2E_CDP_URL ?? "http://localhost:9229",
    );
  } catch {
    t.skip("需要已运行的 Quin Work Dev（CDP 9229）");
    return;
  }
  const page = browser
    .contexts()[0]
    .pages()
    .find((candidate) => candidate.url().includes("localhost:517"));
  assert.ok(page, "需要已运行的 Quin Work Dev");
  const cdp = await page.context().newCDPSession(page);
  const originalClass = await page.locator("html").getAttribute("class");
  try {
    for (const width of [390, 1200]) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((element, value) => {
          element.className = `${value} theme-zai-${value}`;
        }, theme);
        const body = await page.locator("body").innerText();
        assert.match(body, /连接 BigModel|Connect BigModel/);
        assert.match(body, /未连接|Disconnected|Not connected/);
        const buttons = await page.locator("button").allTextContents();
        assert.equal(
          buttons.some((text) => /个人套餐|Personal Plan/.test(text)),
          false,
        );
        assert.equal(
          buttons.some((text) => /团队套餐|Team Plan/.test(text)),
          false,
        );
        assert.doesNotMatch(body, /[¥￥]\s*(49|598)\.00/);
      }
    }
  } finally {
    await page.locator("html").evaluate((element, value) => {
      element.className = value ?? "";
    }, originalClass);
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    await cdp.detach();
    await browser.close();
  }
});
