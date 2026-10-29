interface CustomAboutDialogHtmlInput {
  applicationName: string;
  appVersion: string;
  copyright: string;
  optimizationLine: string;
  slogan: string;
  versionLabel: string;
  okButtonLabel: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createCustomAboutDialogHtml(input: CustomAboutDialogHtmlInput): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'"
    />
    <title>${escapeHtml(input.applicationName)}</title>
    <style>
      :root {
        color-scheme: light dark;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
        --startup-page-bg: #f4f4f5;
        --about-primary: #0a0a0a;
        --about-primary-foreground: #fafafa;
        --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        width: 100%;
        height: 100%;
        margin: 0;
        overflow: hidden;
        background: var(--startup-page-bg);
      }

      body {
        display: grid;
        place-items: center;
        padding: 0;
        user-select: none;
      }

      .about-window {
        width: 100%;
        max-width: 256px;
        height: 280px;
        display: grid;
        place-items: stretch;
        padding: 0;
        background: transparent;
      }

      .about-card {
        width: 100%;
        height: 100%;
        padding: 22px 15px 14px;
        display: flex;
        flex-direction: column;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: #1d1d1f;
        box-shadow: none;
        -webkit-app-region: drag;
      }

      .content {
        width: 100%;
        max-width: 222px;
        margin: 0 auto;
        flex: 1;
        min-height: 0;
      }

      .app-icon {
        width: 52px;
        height: 52px;
        display: flex;
        align-items: center;
        justify-content: center;
        /* 品牌图标自带青绿底板与圆角，不再垫深色底壳，否则会套成「青绿方块外套一层黑底」。 */
        border-radius: 12px;
        color: #ffffff;
      }

      .app-logo {
        width: 52px;
        height: auto;
        display: block;
      }

      .title {
        margin: 20px 0 0;
        font-size: 13.5px;
        line-height: 1.18;
        font-weight: 700;
        letter-spacing: 0;
      }

      /* 主标语：中文 9 字一行，英文 41 字符会折成两行，所以字号压到 11.5px 并允许换行，
         避免把固定 256x312 的窗口撑出裁切。 */
      .slogan {
        margin: 8px 0 0;
        font-size: 11.5px;
        line-height: 1.4;
        font-weight: 500;
        letter-spacing: 0;
        color: #2743d9;
      }

      .meta {
        margin-top: 22px;
        display: flex;
        flex-direction: column;
        gap: 17px;
        font-size: 13px;
        line-height: 1.2;
        font-weight: 400;
        letter-spacing: 0;
        color: #303033;
      }


      .ok-button {
        width: 100%;
        height: 36px;
        border: 0;
        border-radius: 18px;
        background: var(--about-primary);
        color: var(--about-primary-foreground);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        letter-spacing: 0;
        outline: none;
        cursor: default;
        -webkit-app-region: no-drag;
      }

      .ok-button:active {
        background: var(--about-primary-active);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --startup-page-bg: #171717;
          --about-primary: #fafafa;
          --about-primary-foreground: #0a0a0a;
          --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
        }

        .about-card {
          color: #e8e8e8;
        }

        .meta {
          color: #e2e2e2;
        }

        /* 深色底上主色群青对比度不足，用亮色变体（与 styles.css 的 brand-bright 同源）。 */
        .slogan {
          color: #5a6ff0;
        }
      }
    </style>
  </head>
  <body>
    <main class="about-window" aria-label="${escapeHtml(input.applicationName)} About Window">
      <section class="about-card" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div class="content">
          <div class="app-icon" aria-hidden="true">
            <img
              src="data:image/png;base64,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"
              class="app-logo"
              alt=""
              aria-hidden="true"
            />
          </div>
          <h1 id="about-title" class="title">
            ${escapeHtml(input.applicationName)}<br />
            ${escapeHtml(input.versionLabel)} ${escapeHtml(input.appVersion)}
          </h1>
          <p class="slogan">${escapeHtml(input.slogan)}</p>
          <div class="meta">
            ${input.optimizationLine ? `<div>${escapeHtml(input.optimizationLine)}</div>` : ""}
            <div>${escapeHtml(input.copyright)}</div>
          </div>
        </div>
        <div class="spacer"></div>
        <button class="ok-button" type="button" autofocus>${escapeHtml(input.okButtonLabel)}</button>
      </section>
    </main>
    <script>
      const closeWindow = () => window.close();
      document.querySelector(".ok-button")?.addEventListener("click", closeWindow);
      window.addEventListener("keydown", (event) => {
        if (event.key === "Escape" || event.key === "Enter") {
          closeWindow();
        }
      });
    </script>
  </body>
</html>`;
}
