import { describe, expect, it } from "vitest";

describe("desktop deep link url helpers", () => {
  it("recognizes only the unified OAuth callback url", async () => {
    const { isOAuthCallbackUrl } = await import("../src/main/desktopDeepLinkUrl.js");

    expect(isOAuthCallbackUrl(new URL("quin://oauth/callback?code=1&state=s"))).toBe(true);
    expect(isOAuthCallbackUrl(new URL("quin://bigmodel-auth/callback?authCode=1&state=s"))).toBe(
      false,
    );
    expect(isOAuthCallbackUrl(new URL("quin://zai-auth/callback?code=1&state=s"))).toBe(false);
    expect(isOAuthCallbackUrl(new URL("quin://oauth/other?code=1&state=s"))).toBe(false);
    expect(isOAuthCallbackUrl(new URL("https://oauth/callback?code=1&state=s"))).toBe(false);
  });

  it("accepts Linux one-slash callback urls", async () => {
    const { isOAuthCallbackUrl, isPaymentCallbackUrl } =
      await import("../src/main/desktopDeepLinkUrl.js");

    expect(isOAuthCallbackUrl(new URL("quin:/oauth/callback?code=1&state=s"))).toBe(true);
    expect(isOAuthCallbackUrl(new URL("quin:oauth/callback?code=1&state=s"))).toBe(true);
    expect(isPaymentCallbackUrl(new URL("quin:/payment/callback?status=return"))).toBe(true);
    expect(isPaymentCallbackUrl(new URL("quin:payment/callback?status=cancel"))).toBe(true);
  });

  it("recognizes payment callback urls separately from OAuth", async () => {
    const { isOAuthCallbackUrl, isPaymentCallbackUrl } =
      await import("../src/main/desktopDeepLinkUrl.js");

    const paymentUrl = new URL("quin://payment/callback?provider=zai&channel=paypal");
    expect(isPaymentCallbackUrl(paymentUrl)).toBe(true);
    expect(isOAuthCallbackUrl(paymentUrl)).toBe(false);
    expect(isPaymentCallbackUrl(new URL("quin://payment/other"))).toBe(false);
  });

  it("recognizes workspace open urls and extracts the encoded folder path", async () => {
    const { extractWorkspaceOpenPath, isWorkspaceOpenUrl } =
      await import("../src/main/desktopDeepLinkUrl.js");

    const workspaceUrl = new URL("quin://workspace/open?path=%2FUsers%2Fdemo%2FProject%20A%26B");
    expect(isWorkspaceOpenUrl(workspaceUrl)).toBe(true);
    expect(extractWorkspaceOpenPath(workspaceUrl)).toBe("/Users/demo/Project A&B");
    expect(isWorkspaceOpenUrl(new URL("quin://workspace/other?path=%2Ftmp"))).toBe(false);
    expect(extractWorkspaceOpenPath(new URL("quin://workspace/open"))).toBeNull();
  });

  it("只接受不含额外敏感参数的 share import code", async () => {
    const { extractShareImportCode, isShareImportUrl } =
      await import("../src/main/desktopDeepLinkUrl.js");
    const valid = new URL("quin://share/import?code=abc_DEF-123");
    expect(isShareImportUrl(valid)).toBe(true);
    expect(extractShareImportCode(valid)).toBe("abc_DEF-123");
    expect(extractShareImportCode(new URL("quin://share/import"))).toBeNull();
    expect(extractShareImportCode(new URL("quin://share/import?code=bad%2Fcode"))).toBeNull();
    expect(isShareImportUrl(new URL("https://share/import?code=abc"))).toBe(false);
  });

  it("extracts protocol urls from desktop argv variants", async () => {
    const { extractDeepLinkUrlFromArgs } = await import("../src/main/desktopDeepLinkUrl.js");

    expect(
      extractDeepLinkUrlFromArgs(["/opt/Quin Work/quin", "quin://oauth/callback?code=1&state=s"]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs([
        "/opt/Quin Work/quin",
        "--open-url=quin://oauth/callback?code=1&state=s",
      ]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs([
        "/opt/Quin Work/quin",
        "quin%3A%2F%2Foauth%2Fcallback%3Fcode%3D1%26state%3Ds",
      ]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs([
        "/opt/Quin Work/quin",
        "quin%253A%252F%252Foauth%252Fcallback%253Fcode%253D1%2526state%253Ds",
      ]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs(["/opt/Quin Work/quin", "quin://oauth/callback?code=1", "&state=s"]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs(["/opt/Quin Work/quin", "quin://oauth/callback?code=1&amp;state=s"]),
    ).toBe("quin://oauth/callback?code=1&state=s");
    expect(
      extractDeepLinkUrlFromArgs([
        "/opt/Quin Work/quin",
        "quin://payment/callback?provider=zai",
        "&channel=paypal",
        "&status=return",
      ]),
    ).toBe("quin://payment/callback?provider=zai&channel=paypal&status=return");
    expect(
      extractDeepLinkUrlFromArgs([
        "/Applications/Quin Work.app/Contents/MacOS/Quin Work",
        "quin://workspace/open?path=%2FUsers%2Fdemo%2FProject%2520A",
      ]),
    ).toBe("quin://workspace/open?path=%2FUsers%2Fdemo%2FProject%2520A");
  });

  it("returns null when argv does not contain a deep link", async () => {
    const { extractDeepLinkUrlFromArgs } = await import("../src/main/desktopDeepLinkUrl.js");

    expect(extractDeepLinkUrlFromArgs(["/opt/Quin Work/quin", "--no-sandbox"])).toBeNull();
  });

  it("extracts Windows open workspace argv without URL decoding", async () => {
    const { extractOpenWorkspacePathFromArgs } = await import("../src/main/desktopDeepLinkUrl.js");

    expect(
      extractOpenWorkspacePathFromArgs([
        "C:\\Program Files\\Quin Work\\Quin Work.exe",
        "--open-workspace",
        "C:\\Users\\demo\\Project A&B#1",
      ]),
    ).toBe("C:\\Users\\demo\\Project A&B#1");
    expect(
      extractOpenWorkspacePathFromArgs([
        "C:\\Program Files\\Quin Work\\Quin Work.exe",
        "--open-workspace=C:\\Users\\demo\\Project%20A",
      ]),
    ).toBe("C:\\Users\\demo\\Project%20A");
    expect(extractOpenWorkspacePathFromArgs(["Quin Work.exe", "--open-workspace", 'C:"'])).toBe("C:\\");
    expect(extractOpenWorkspacePathFromArgs(["Quin Work.exe", "--open-workspace", 'C:\\repo"'])).toBe(
      "C:\\repo\\",
    );
    expect(extractOpenWorkspacePathFromArgs(["Quin Work.exe", "--open-workspace"])).toBeNull();
  });

  it("passes parsed deep links through single instance additionalData", async () => {
    const {
      createDeepLinkSingleInstanceData,
      extractDeepLinkUrlFromSingleInstanceData,
      extractOpenWorkspacePathFromSingleInstanceData,
    } = await import("../src/main/desktopDeepLinkUrl.js");

    const additionalData = createDeepLinkSingleInstanceData([
      "/opt/Quin Work/quin",
      "quin%253A%252F%252Foauth%252Fcallback%253Fcode%253D1%2526state%253Ds",
      "--open-workspace=C:\\Users\\demo\\Project A",
    ]);

    expect(extractDeepLinkUrlFromSingleInstanceData(additionalData)).toBe(
      "quin://oauth/callback?code=1&state=s",
    );
    expect(extractOpenWorkspacePathFromSingleInstanceData(additionalData)).toBe(
      "C:\\Users\\demo\\Project A",
    );
    expect(extractDeepLinkUrlFromSingleInstanceData({ deepLinkUrl: "https://example.com" })).toBe(
      null,
    );
  });

  it("extracts system open-with attachment paths only for registered extensions", async () => {
    const {
      createDeepLinkSingleInstanceData,
      extractOpenAttachmentPathsFromArgs,
      extractOpenAttachmentPathsFromSingleInstanceData,
    } = await import("../src/main/desktopDeepLinkUrl.js");

    const args = [
      // argv[0] 是可执行文件；开关参数、deep link、相对路径与未登记扩展名都不算附件。
      "/opt/Quin Work/quin",
      "C:\\Users\\demo\\report.pdf",
      "/home/demo/notes.txt",
      "--open-workspace=C:\\Users\\demo\\Project A",
      "quin://oauth/callback?code=1&state=s",
      "relative.pdf",
      "C:\\Users\\demo\\main.ts",
      "C:\\Users\\demo\\clip.mkv",
      "C:\\Users\\demo\\report.pdf",
    ];
    expect(extractOpenAttachmentPathsFromArgs(args)).toEqual([
      "C:\\Users\\demo\\report.pdf",
      "/home/demo/notes.txt",
    ]);

    // 第二实例 additionalData 里应带上同一批路径（Linux 的 argv 可能被桌面环境改写）。
    expect(
      extractOpenAttachmentPathsFromSingleInstanceData(createDeepLinkSingleInstanceData(args)),
    ).toEqual(["C:\\Users\\demo\\report.pdf", "/home/demo/notes.txt"]);

    // 不信任 additionalData 里的任意字符串：非字符串项与未登记扩展名都要丢掉。
    expect(
      extractOpenAttachmentPathsFromSingleInstanceData({
        openAttachmentPaths: ["C:\\Users\\demo\\sheet.xlsx", 42, "C:\\Users\\demo\\a.exe"],
      }),
    ).toEqual(["C:\\Users\\demo\\sheet.xlsx"]);
    expect(extractOpenAttachmentPathsFromSingleInstanceData({})).toBeNull();
    expect(extractOpenAttachmentPathsFromSingleInstanceData("C:\\demo.pdf")).toBeNull();
  });

  it("registers attachment file associations without code or mkv/avi", async () => {
    const { buildAttachmentFileAssociations, hasAttachmentFileAssociationExtension } =
      await import("../scripts/attachment-file-associations.mjs");

    expect(hasAttachmentFileAssociationExtension("C:\\Users\\demo\\REPORT.PDF")).toBe(true);
    expect(hasAttachmentFileAssociationExtension("/home/demo/sheet.xlsx")).toBe(true);
    // 代码文件与放不出来的视频容器刻意不登记（见脚本内注释）。
    expect(hasAttachmentFileAssociationExtension("C:\\Users\\demo\\main.ts")).toBe(false);
    expect(hasAttachmentFileAssociationExtension("C:\\Users\\demo\\clip.mkv")).toBe(false);
    expect(hasAttachmentFileAssociationExtension("C:\\Users\\demo\\clip.avi")).toBe(false);

    const associations = buildAttachmentFileAssociations("Quin Work");
    // 只登记为备选打开程序，不抢系统默认。
    expect(associations.every((item) => item.role === "Viewer")).toBe(true);
    expect(associations.every((item) => item.rank === "Alternate")).toBe(true);
    expect(associations.map((item) => item.name)).toContain("Quin Work PDF");
    expect(associations.flatMap((item) => item.ext)).toContain("pdf");
  });

  it("builds Windows Explorer registry operations for folder context menu", async () => {
    const { buildWindowsOpenFolderCommand, buildWindowsOpenFolderRegistryOperations } =
      await import("../src/main/desktopWindowsOpenFolderContextMenu.js");

    expect(buildWindowsOpenFolderCommand("C:\\Program Files\\Quin Work\\Quin Work.exe")).toBe(
      '"C:\\Program Files\\Quin Work\\Quin Work.exe" --open-workspace "%1"',
    );
    expect(
      buildWindowsOpenFolderCommand("C:\\Electron\\electron.exe", ["C:\\repo\\desktop\\main.js"]),
    ).toBe('"C:\\Electron\\electron.exe" "C:\\repo\\desktop\\main.js" --open-workspace "%1"');

    const operations = buildWindowsOpenFolderRegistryOperations({
      executablePath: "C:\\Program Files\\Quin Work\\Quin Work.exe",
      locale: "en-US",
    });

    expect(operations).toContainEqual({
      args: [
        "add",
        "HKCU\\Software\\Classes\\Directory\\shell\\Quin Work.OpenInQuin Work\\command",
        "/ve",
        "/d",
        '"C:\\Program Files\\Quin Work\\Quin Work.exe" --open-workspace "%1"',
        "/f",
      ],
    });
    expect(operations).toContainEqual({
      args: [
        "add",
        "HKCU\\Software\\Classes\\Drive\\shell\\Quin Work.OpenInQuin Work\\command",
        "/ve",
        "/d",
        '"C:\\Program Files\\Quin Work\\Quin Work.exe" --open-workspace "%1"',
        "/f",
      ],
    });
  });

  it("builds localized Windows Explorer registry menu labels", async () => {
    const { buildWindowsOpenFolderRegistryOperations, getWindowsOpenFolderMenuName } =
      await import("../src/main/desktopWindowsOpenFolderContextMenu.js");

    expect(getWindowsOpenFolderMenuName("zh-CN")).toBe("在 Quin Work 中打开");
    expect(getWindowsOpenFolderMenuName("en-US")).toBe("Open in Quin Work");

    const operations = buildWindowsOpenFolderRegistryOperations({
      executablePath: "C:\\Program Files\\Quin Work\\Quin Work.exe",
      locale: "zh-CN",
    });

    expect(operations).toContainEqual({
      args: [
        "add",
        "HKCU\\Software\\Classes\\Directory\\shell\\Quin Work.OpenInQuin Work",
        "/ve",
        "/d",
        "在 Quin Work 中打开",
        "/f",
      ],
    });
    expect(operations).toContainEqual({
      args: [
        "add",
        "HKCU\\Software\\Classes\\Directory\\shell\\Quin Work.OpenInQuin Work",
        "/v",
        "MUIVerb",
        "/t",
        "REG_SZ",
        "/d",
        "在 Quin Work 中打开",
        "/f",
      ],
    });
  });
});
