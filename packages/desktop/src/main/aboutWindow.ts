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
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        background: linear-gradient(180deg, #000000 0%, #151718 100%);
        color: #ffffff;
        box-shadow: 0 10px 13px -3px rgb(0 0 0 / 0.2), 0 4px 5px -3px rgb(0 0 0 / 0.2);
      }

      .app-logo {
        width: 30px;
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
        color: #6e874b;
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

        /* 深色底上主色绿对比度不足，用亮色变体（与 styles.css 的 brand-bright 同源）。 */
        .slogan {
          color: #8fa969;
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
