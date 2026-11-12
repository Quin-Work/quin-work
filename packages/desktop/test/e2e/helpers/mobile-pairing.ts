import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { createServer } from "node:http";
import { resolve } from "node:path";
import type { ConsoleMessage, Page, Request } from "playwright-core";

/**
 * 手机网页配对 helper。
 *
 * 迁移自上游 `helpers/mobile-pairing.ts` + `helpers/web-remote-unread.ts` +
 * `helpers/web-remote-control-session-events-fixture.ts` 中「手机端如何拿到配对链接并进入页面」的部分。
 *
 * 有意不迁：
 * - 上游 `prepareWebRemoteControlSessionEventsFixture()`：依赖 `@quin/shared/testing/fake-relay-v2`
 *   与 `@quin/shared/web-remote-relay`，Quin 未移植这套 relay 契约模块，fake relay 夹具不存在；
 * - 上游 `seedMobileFixtureLogin()` / `replayStaleBootstrapAfterReconnect()` / `readMobileTaskView()` /
 *   `waitMobileTaskView()`：分别依赖 `ZCODE_E2E_REMOTE_AUTH_GATE_URL` 与上述 relay 契约。
 * 需要这些能力时，先补齐 relay 契约模块再迁，不要在 e2e 里自建假 relay。
 */

/** Desktop 合成账号只需四项 localStorage 凭据即可进入 loopback 手机端。 */
export const WEB_REMOTE_CONTROL_FIXTURE_CREDENTIALS = {
  "oauth:active_provider": "zai",
  "oauth:zai:access_token": "mock-token",
  "oauth:zai:user_info": JSON.stringify({
    id: "quin-e2e-user",
    username: "Quin E2E",
    displayName: "Quin E2E",
  }),
  quinjwttoken: "mock-token",
};

/** 把配对链接压成 origin+pathname，诊断记录里不带查询串与 hash 里的配对凭据。 */
function publicUrl(value: string): string {
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    return "<invalid-url>";
  }
}

/** 配对参数只留在内存；错误、控制台和页面文本不能把它们带入诊断记录。 */
export function redactMobileDiagnosticText(text: string, pairingUrl: string): string {
  const url = new URL(pairingUrl);
  const values = [
    ...url.searchParams.values(),
    ...new URLSearchParams(url.hash.slice(1)).values(),
    url.hash.slice(1),
  ];
  let result = text.split(pairingUrl).join(publicUrl(pairingUrl));
  for (const value of values) {
    if (value.length < 4) continue;
    result = result.split(value).join("<REDACTED>");
  }
  return result.replace(/https?:\/\/[^\s"'<>]+/gu, publicUrl);
}

/** 保留真实手机页面配对链路，同时在关闭 Playwright 上下文前保存失败现场。 */
export async function openMobilePairingPage(
  page: Page,
  pairingUrl: string,
  options: { artifactDir: string; caseMarker: string; phase: string; readySelector: string },
): Promise<void> {
  const redact = (value: string) => redactMobileDiagnosticText(value, pairingUrl);
  const failures: string[] = [];
  const record = (value: string) => {
    if (failures.length < 50) failures.push(redact(value));
  };
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() === "error") record(message.text());
  };
  const onPageError = (error: Error) => record(error.message);
  const onRequestFailed = (request: Request) =>
    record(`${publicUrl(request.url())}: ${request.failure()?.errorText ?? "request failed"}`);
  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  page.on("requestfailed", onRequestFailed);
  try {
    await page.goto(pairingUrl, { waitUntil: "domcontentloaded", timeout: 45_000 });
    // 新首页已展示共享项目/任务，不再渲染旧“已连接”文案；必须等调用方指定的真实内容。
    // Desktop 的手机连接状态仍由各 case 独立核对，空侧栏不能作为配对成功证据。
    const connected = page.locator(options.readySelector);
    const onboarding = page.getByTestId("onboarding-page");
    // 隔离测试账号可能尚未完成引导；通过真实“三步跳过”完成初始化。
    // 只点关闭不会保存记录，bridge 恢复重建 Root 时引导会再次遮住会话。
    await connected.or(onboarding).first().waitFor({ timeout: 60_000 });
    if (await onboarding.isVisible()) {
      for (const step of [1, 2, 3]) {
        await onboarding
          .locator('li[aria-current="step"]')
          .filter({ hasText: `${step}.` })
          .waitFor();
        await onboarding.getByRole("button", { name: /^(跳过|Skip)$/u }).click();
      }
      // Source Host 不一定提供引导记录 channel；偏好保存完成后仍可见时正常退出，
      // 让远控用例只依赖已保存的初始化偏好，不依赖引导记录 channel 的可用性。
      await page.waitForFunction(() => {
        const onboarding = document.querySelector('[data-testid="onboarding-page"]');
        return (
          !onboarding ||
          Array.from(onboarding.querySelectorAll("button")).some(
            (button) =>
              /^(开始使用|Get started)$/u.test(button.textContent?.trim() ?? "") &&
              !button.disabled,
          )
        );
      });
      if (await onboarding.isVisible()) {
        const saveError = onboarding.getByRole("alert");
        if (await saveError.isVisible()) {
          throw new Error(`首次引导偏好保存失败：${await saveError.textContent()}`);
        }
        await onboarding.getByRole("button", { name: /退出引导|Exit onboarding/u }).click();
      }
      await onboarding.waitFor({ state: "hidden", timeout: 30_000 });
    }
    await connected.waitFor({ timeout: 60_000 });
  } catch (error) {
    const prefix = resolve(
      options.artifactDir,
      `mobile-${options.phase.replace(/[^a-z0-9-]/giu, "-")}`,
    );
    try {
      await mkdir(options.artifactDir, { recursive: true });
      const snapshot = await page.evaluate(() => ({
        title: document.title,
        text: (document.body?.innerText ?? "").slice(0, 6000),
        testIds: Array.from(document.querySelectorAll<HTMLElement>("[data-testid]")).map(
          (node) => node.dataset.testid,
        ),
        scripts: Array.from(document.scripts)
          .map((node) => node.src)
          .filter(Boolean),
      }));
      await writeFile(
        `${prefix}.json`,
        JSON.stringify(
          {
            url: publicUrl(page.url()),
            ...snapshot,
            text: redact(snapshot.text),
            scripts: snapshot.scripts.map(publicUrl),
            failures,
          },
          null,
          2,
        ),
      );
      await page.screenshot({ path: `${prefix}.png`, fullPage: true });
    } catch (captureError) {
      record(`诊断采集失败: ${String(captureError)}`);
    }
    throw new Error(
      `${options.caseMarker}: 手机配对失败；${redact(String(error))}；${failures.join(" | ")}`,
    );
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
    page.off("requestfailed", onRequestFailed);
  }
}

/** 手机端从任务详情回到任务首页；只有真实返回按钮可见时才点。 */
export async function showMobileTaskHome(page: Page) {
  const back = page.getByRole("button", { name: /^(返回任务首页|Back to task home)$/u });
  if (await back.isVisible()) await back.click();
  await page.getByTestId("sidebar").waitFor();
}

/** 手机 Web 首页的默认来源；Quin 未带 e2e-mobile-web-server 脚本，允许显式指定。 */
function defaultMobileWebOrigin(): string {
  return process.env.QUIN_E2E_MOBILE_WEB_ORIGIN?.trim() || "http://127.0.0.1:5173";
}

/**
 * 通过真实「复制链接」拿到手机配对 URL。
 * 配对凭据只经内存 loopback receiver，不进入 WebDriver 返回值与日志。
 */
export async function obtainUnreadPairingUrl(
  expectedOrigin = defaultMobileWebOrigin(),
): Promise<string> {
  let receive!: (url: string) => void;
  const pairing = new Promise<string>((resolveUrl) => {
    receive = resolveUrl;
  });
  const receiver = createServer(async (request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    if (request.method === "OPTIONS") {
      response.end();
      return;
    }
    let url = "";
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 读取 body 的惯用写法，chunk 本身不使用
    for await (const chunk of request) url += String(chunk);
    receive(url);
    response.end();
  });
  receiver.listen(0, "127.0.0.1");
  await once(receiver, "listening");
  const address = receiver.address();
  if (!address || typeof address === "string") throw new Error("手机配对 receiver 不可用");
  try {
    await browser.execute((port) => {
      const target = window as Window & { __quinPairingClipboardRestore?: () => void };
      const original = navigator.clipboard.writeText.bind(navigator.clipboard);
      target.__quinPairingClipboardRestore = () => {
        navigator.clipboard.writeText = original;
      };
      navigator.clipboard.writeText = async (url) => {
        await fetch(`http://127.0.0.1:${port}`, { method: "POST", body: url });
      };
    }, address.port);
    await $(
      'button[aria-label="移动端远程控制"], button[aria-label="Mobile remote control"]',
    ).click();
    await browser.waitUntil(
      () =>
        browser.execute(() => {
          const copy = Array.from(
            document.querySelectorAll<HTMLButtonElement>(
              '[data-testid="web-remote-control-dialog-scroll"] button',
            ),
          ).find(
            (button) => /^(复制链接|Copy link)$/u.test(button.innerText.trim()) && !button.disabled,
          );
          copy?.click();
          return Boolean(copy);
        }),
      { timeout: 60000, timeoutMsg: "配对链接不可用" },
    );
    const url = await pairing;
    if (new URL(url).origin !== expectedOrigin)
      throw new Error(`手机配对要求 loopback Web 前端（期望 ${expectedOrigin}，实际 ${new URL(url).origin}）`);
    await browser.keys("Escape");
    return url;
  } finally {
    await browser.execute(() => {
      const target = window as Window & { __quinPairingClipboardRestore?: () => void };
      target.__quinPairingClipboardRestore?.();
      delete target.__quinPairingClipboardRestore;
    });
    await new Promise<void>((done, reject) =>
      receiver.close((error) => (error ? reject(error) : done())),
    );
  }
}
