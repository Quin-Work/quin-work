import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_BROWSER_URL,
  displayBrowserUrl,
  INITIAL_BROWSER_STATE,
  isAllowedBrowserUrl,
  isCertificateBrowserLoadErrorCode,
  isDefaultBrowserOpenableUrl,
  isRecoverableBrowserGuestExitReason,
  normalizeBrowserUrl,
  resolveMessageLinkOpenTarget,
  safeWebviewCall,
} from "../src/embeddedBrowserHelpers.js";

/**
 * 内置浏览器边界上的纯函数（地址栏归一化、协议白名单、证书码区间、guest 竞态收敛）。
 *
 * 这些函数的价值全在**边界**上：地址栏在什么情况下改走 HTTP、哪些协议根本不放进 webview、
 * 哪种 guest 退出可以原位恢复、哪些 webview 异常必须继续上抛。所以每个负例前面都先放一条
 * 同结构的合法样本，避免「整条路径本来就不通」造成的假通过。
 */

test("地址栏归一化：公网裸域名补 https，本机与私网地址改走 http", () => {
  // 基准样本先立住，后面的 null 才说明是地址本身被拒，而不是这条路径不通
  assert.equal(normalizeBrowserUrl("https://example.com"), "https://example.com");
  assert.equal(normalizeBrowserUrl("example.com"), "https://example.com");
  assert.equal(
    normalizeBrowserUrl("www.example.com/path?q=1#h"),
    "https://www.example.com/path?q=1#h",
  );

  // 一律补 https 会让 localhost 与常见开发端口打不开，这些地址必须走 HTTP
  assert.equal(normalizeBrowserUrl("localhost:3000"), "http://localhost:3000");
  assert.equal(normalizeBrowserUrl("127.0.0.1:8080"), "http://127.0.0.1:8080");
  assert.equal(normalizeBrowserUrl("192.168.1.5"), "http://192.168.1.5");
  assert.equal(normalizeBrowserUrl("foo.local"), "http://foo.local");
  assert.equal(normalizeBrowserUrl("app.test"), "http://app.test");
  assert.equal(normalizeBrowserUrl("::1"), "http://[::1]");
  assert.equal(normalizeBrowserUrl("[::1]:8080"), "http://[::1]:8080");
  assert.equal(normalizeBrowserUrl("//localhost:3000/x"), "http://localhost:3000/x");
});

test("私网判定边界：172.16 到 172.31 走 http，紧邻的 172.32 回到 https", () => {
  assert.equal(normalizeBrowserUrl("172.16.0.1"), "http://172.16.0.1");
  assert.equal(normalizeBrowserUrl("172.31.255.255"), "http://172.31.255.255");
  assert.equal(normalizeBrowserUrl("172.32.0.1"), "https://172.32.0.1");
  assert.equal(normalizeBrowserUrl("10.0.0.9"), "http://10.0.0.9");

  // 0.0.0.0 通配地址与 169.254 链路本地算本机侧，0.0.0.1 不是
  assert.equal(normalizeBrowserUrl("0.0.0.0"), "http://0.0.0.0");
  assert.equal(normalizeBrowserUrl("0.0.0.1"), "https://0.0.0.1");
  assert.equal(normalizeBrowserUrl("169.254.255.255"), "http://169.254.255.255");
});

test("显式端口决定 http/https：443 保持 https，其它端口改走 http", () => {
  assert.equal(normalizeBrowserUrl("example.com:8080"), "http://example.com:8080");
  assert.equal(normalizeBrowserUrl("example.com:8443"), "http://example.com:8443");
  // 443 是 https 默认端口，补出来的文本仍保留调用方写的端口
  assert.equal(normalizeBrowserUrl("example.com:443"), "https://example.com:443");
});

test("负例：白名单协议原样放行，其余协议与空输入一律 null", () => {
  assert.equal(normalizeBrowserUrl("about:blank"), "about:blank");
  assert.equal(normalizeBrowserUrl("file:///c:/tmp/a.html"), "file:///c:/tmp/a.html");
  assert.equal(normalizeBrowserUrl("data:text/plain,hi"), "data:text/plain,hi");
  // 首尾空白会先裁掉
  assert.equal(normalizeBrowserUrl("  https://a.com/x  "), "https://a.com/x");

  for (const rejected of [
    "javascript:alert(1)",
    "vbscript:msgbox(1)",
    "mailto:a@b.com",
    "ftp://example.com",
    "chrome://settings",
    "999.1.1.1",
    "1.2.3.4.5",
    "example.com:99999",
    "",
    "   ",
  ]) {
    assert.equal(normalizeBrowserUrl(rejected), null, rejected);
  }
});

test("内置浏览器白名单比系统浏览器入口宽：about 与 data 只在内置浏览器可用", () => {
  // 基准：https 与 file 两边都放行
  assert.equal(isAllowedBrowserUrl("https://example.com"), true);
  assert.equal(isDefaultBrowserOpenableUrl("https://example.com"), true);
  assert.equal(isAllowedBrowserUrl("file:///c:/a"), true);
  assert.equal(isDefaultBrowserOpenableUrl("file:///c:/a"), true);

  // 分叉点：about / data 是内置浏览器额外的能力，不能交给系统默认浏览器
  assert.equal(isAllowedBrowserUrl("about:blank"), true);
  assert.equal(isDefaultBrowserOpenableUrl("about:blank"), false);
  assert.equal(isAllowedBrowserUrl("data:text/plain,hi"), true);
  assert.equal(isDefaultBrowserOpenableUrl("data:text/plain,hi"), false);

  // 负例：没有协议头的输入两边都不能过（new URL 会抛，走 catch 分支）
  assert.equal(isAllowedBrowserUrl("example.com"), false);
  assert.equal(isDefaultBrowserOpenableUrl("//example.com"), false);
  assert.equal(isAllowedBrowserUrl("javascript:alert(1)"), false);
  assert.equal(isDefaultBrowserOpenableUrl("javascript:alert(1)"), false);
  assert.equal(isAllowedBrowserUrl(""), false);
  assert.equal(isDefaultBrowserOpenableUrl(""), false);
});

test("证书错误码区间是闭区间：-217 与 -200 算证书失败，紧邻的 -218 与 -199 不算", () => {
  assert.equal(isCertificateBrowserLoadErrorCode(-209), true);
  assert.equal(isCertificateBrowserLoadErrorCode(-217), true);
  assert.equal(isCertificateBrowserLoadErrorCode(-200), true);
  assert.equal(isCertificateBrowserLoadErrorCode(-218), false);
  assert.equal(isCertificateBrowserLoadErrorCode(-199), false);

  // DNS / 连接类失败与「没有错误码」都不能给出忽略证书校验的指引
  assert.equal(isCertificateBrowserLoadErrorCode(-105), false);
  assert.equal(isCertificateBrowserLoadErrorCode(0), false);
  assert.equal(isCertificateBrowserLoadErrorCode(null), false);
  assert.equal(isCertificateBrowserLoadErrorCode(undefined), false);
  assert.equal(isCertificateBrowserLoadErrorCode(Number.NaN), false);
});

test("guest 异常退出：只有进程被回收的五种可原位恢复，启动与完整性失败必须排除", () => {
  assert.equal(isRecoverableBrowserGuestExitReason("abnormal-exit"), true);
  assert.equal(isRecoverableBrowserGuestExitReason("killed"), true);
  assert.equal(isRecoverableBrowserGuestExitReason("crashed"), true);
  assert.equal(isRecoverableBrowserGuestExitReason("oom"), true);
  assert.equal(isRecoverableBrowserGuestExitReason("memory-eviction"), true);

  // launch / integrity failure 不是「原页面被回收」，重建会形成无限循环
  assert.equal(isRecoverableBrowserGuestExitReason("launch-failed"), false);
  assert.equal(isRecoverableBrowserGuestExitReason("integrity-failure"), false);
  // 空值与大小写不同的写法都不命中（前缀匹配之外的输入不算恢复理由）
  assert.equal(isRecoverableBrowserGuestExitReason(""), false);
  assert.equal(isRecoverableBrowserGuestExitReason("crashed "), false);
  assert.equal(isRecoverableBrowserGuestExitReason("Crashed"), false);
});

test("安全 webview 调用：正常返回结果，fallback 与 onDetached 都不参与", () => {
  let calls = 0;
  let detached = 0;
  const result = safeWebviewCall(
    () => {
      calls += 1;
      return "title";
    },
    "fallback",
    () => {
      detached += 1;
    },
  );

  assert.equal(result, "title");
  assert.equal(calls, 1);
  assert.equal(detached, 0);
});

test("guest 未挂载或 frame 已销毁：吞掉并返回 fallback，同时回调 onDetached", () => {
  const error = new Error(
    "The WebView must be attached to the DOM and the dom-ready event emitted before this method can be called.",
  );
  const seen: unknown[] = [];
  assert.equal(
    safeWebviewCall(
      () => {
        throw error;
      },
      "fallback",
      (thrown) => seen.push(thrown),
    ),
    "fallback",
  );
  assert.deepEqual(seen, [error]);

  // 第二类生命周期竞态
  assert.equal(
    safeWebviewCall(() => {
      throw new Error("Render frame was disposed");
    }, null),
    null,
  );

  // 抛字符串（非 Error）也按消息片段识别；onDetached 可省略
  assert.equal(
    safeWebviewCall((): boolean => {
      throw "must be attached to the DOM";
    }, false),
    false,
  );
});

test("负例：非生命周期错误必须继续上抛，不能被静默吞掉", () => {
  let detached = 0;
  assert.throws(
    () =>
      safeWebviewCall(
        () => {
          throw new Error("boom");
        },
        "fallback",
        () => {
          detached += 1;
        },
      ),
    /boom/,
  );
  assert.equal(detached, 0);

  // 只有 Error 实例与字符串会被读消息；普通对象即使带着同样的 message 也算未知异常
  assert.throws(
    () =>
      safeWebviewCall(() => {
        throw { message: "must be attached to the DOM" };
      }, "fallback"),
    (thrown: unknown) => (thrown as { message?: string }).message === "must be attached to the DOM",
  );

  // 抛 undefined 同样不能被当成生命周期错误
  assert.throws(() =>
    safeWebviewCall(() => {
      throw undefined;
    }, "fallback"),
  );
});

test("消息链接目标：公网绝对地址走系统浏览器，本机与私网走内置浏览器", () => {
  // 基准：同样是合法 http(s) 绝对地址，公网与本机的判定相反
  assert.equal(resolveMessageLinkOpenTarget({ href: "https://example.com/a" }), "external-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "http://localhost:5173" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "http://127.0.0.1:8080/x" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "http://[::1]:3000" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "https://docs.local" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "https://x.test" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "http://172.31.0.0" }), "app-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "http://172.32.0.0" }), "external-browser");
});

test("消息链接目标：两个强制标志是互补的，同传时以 forceExternal 为准", () => {
  assert.equal(
    resolveMessageLinkOpenTarget({ href: "http://localhost:5173", forceExternal: true }),
    "external-browser",
  );
  assert.equal(
    resolveMessageLinkOpenTarget({ href: "https://example.com/a", forceInApp: true }),
    "app-browser",
  );
  assert.equal(
    resolveMessageLinkOpenTarget({
      forceExternal: true,
      forceInApp: true,
      href: "http://localhost:5173",
    }),
    "external-browser",
  );
  // 显式传 false 等于没传，回落到启发式
  assert.equal(
    resolveMessageLinkOpenTarget({
      forceExternal: false,
      forceInApp: false,
      href: "http://localhost:5173",
    }),
    "app-browser",
  );
});

test("消息链接目标只认 http(s) 绝对地址：file、about 与裸主机名都算外部链接", () => {
  // 基准：本机 http(s) 绝对地址才判定为内置浏览器
  assert.equal(resolveMessageLinkOpenTarget({ href: "https://localhost:3000" }), "app-browser");

  // 地址栏能补出协议的裸地址，在这里不会被补：判定要求调用方给的就是绝对 URL
  assert.equal(normalizeBrowserUrl("127.0.0.1"), "http://127.0.0.1");
  assert.equal(resolveMessageLinkOpenTarget({ href: "127.0.0.1" }), "external-browser");

  assert.equal(resolveMessageLinkOpenTarget({ href: "file:///c:/a.html" }), "external-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "about:blank" }), "external-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "" }), "external-browser");
  assert.equal(resolveMessageLinkOpenTarget({ href: "not a url" }), "external-browser");
  assert.equal(
    resolveMessageLinkOpenTarget({ href: "http://localhost:99999" }),
    "external-browser",
  );
});

test("初始浏览器状态与地址栏展示：默认 about:blank，但地址栏显示空串", () => {
  assert.equal(DEFAULT_BROWSER_URL, "about:blank");
  assert.deepEqual(INITIAL_BROWSER_STATE, {
    canGoBack: false,
    canGoForward: false,
    currentUrl: DEFAULT_BROWSER_URL,
    errorMessage: null,
    loadErrorCode: null,
    guestFailure: null,
    isLoading: false,
    isReady: false,
    title: "",
  });

  // 空白默认页只用于承载 webview，地址栏不该把它当用户输入展示
  assert.equal(displayBrowserUrl(DEFAULT_BROWSER_URL), "");
  assert.equal(displayBrowserUrl(""), "");
  assert.equal(displayBrowserUrl("https://example.com/a"), "https://example.com/a");
});
