import assert from "node:assert/strict";
import test from "node:test";
import {
  basenameFromPath,
  countClipboardTextLines,
  createClipboardTextAttachmentFilename,
  formatAttachmentSize,
  inferAttachmentMimeType,
  isTextLikeAttachment,
  shouldPreferSpreadsheetClipboardText,
} from "../src/lib/chatAttachmentMetadata.js";

/**
 * chatAttachmentMetadata 的可观察契约：粘贴内容以文本还是图片进入会话、附件算不算文本、
 * 以及附件列表里显示的体积字符串。
 *
 * 每条断言的取值都用一次性探针核对过实现（含大小写、边界、负数等），不按命名推测。
 */

test("shouldPreferSpreadsheetClipboardText：制表符本身就是多列复制的证据", () => {
  // 基准样本：同形状的合法输入先证明能通过
  assert.equal(shouldPreferSpreadsheetClipboardText("a\tb", ""), true);
  assert.equal(shouldPreferSpreadsheetClipboardText("\t", ""), true);
  // 只有换行、且 HTML 没有表格痕迹时不抢
  assert.equal(shouldPreferSpreadsheetClipboardText("a\nb", "<div>plain</div>"), false);
});

test("shouldPreferSpreadsheetClipboardText：文本为空时一律不抢，即使 HTML 带着完整表格标记", () => {
  assert.equal(
    shouldPreferSpreadsheetClipboardText("", "<table><tr><td>1</td></tr></table>"),
    false,
  );
  assert.equal(shouldPreferSpreadsheetClipboardText("", "Excel.Sheet"), false);
  // 只差一个字符：空白文本算非空，因此仍然抢
  assert.equal(shouldPreferSpreadsheetClipboardText(" ", "<table>"), true);
});

test("shouldPreferSpreadsheetClipboardText：没有制表符时由 Excel HTML 标记接管判定", () => {
  // Excel 单单元格复制没有制表符，只能靠 HTML 证据
  for (const html of [
    "<table>",
    "<table",
    "<TABLE>",
    "Excel.Sheet",
    "excel.sheet",
    "urn:schemas-microsoft-com:office:excel",
    "Microsoft Excel",
    "Microsoft  Excel",
    "mso-number-format",
    "mso-displayed-decimal-separator",
  ]) {
    assert.equal(shouldPreferSpreadsheetClipboardText("plain", html), true, html);
  }
});

test("shouldPreferSpreadsheetClipboardText：形近标记不算证据（标记必须落在词边界上）", () => {
  // 基准：真正的标记仍然为真，下面的负例才说明是边界判断在起作用
  assert.equal(shouldPreferSpreadsheetClipboardText("plain", "<table>"), true);
  assert.equal(shouldPreferSpreadsheetClipboardText("plain", "mso-number-format"), true);

  for (const html of [
    "<tablecloth>",
    "ExcelSheets",
    "MicrosoftExcel",
    "excel",
    "xls",
    "mso-number-formats",
    "mso-displayed-decimal-separators",
    "xlsmso-number-format",
    "urn:schemas-microsoft-com:office:word",
  ]) {
    assert.equal(shouldPreferSpreadsheetClipboardText("plain", html), false, html);
  }
});

test("countClipboardTextLines：空串算 0 行，非空至少 1 行", () => {
  assert.equal(countClipboardTextLines(""), 0);
  assert.equal(countClipboardTextLines("a"), 1);
  assert.equal(countClipboardTextLines(" "), 1);
  assert.equal(countClipboardTextLines("\t\t"), 1);
});

test("countClipboardTextLines：CRLF 只算一次换行，LF 与单独 CR 各算一次", () => {
  assert.equal(countClipboardTextLines("a\nb"), 2);
  assert.equal(countClipboardTextLines("a\r\nb"), 2);
  assert.equal(countClipboardTextLines("a\rb"), 2);
  assert.equal(countClipboardTextLines("a\n\nb"), 3);
  assert.equal(countClipboardTextLines("a\r\rb"), 3);
  assert.equal(countClipboardTextLines("a\n\rb"), 3);
  assert.equal(countClipboardTextLines("a\r\n\r\nb"), 3);
});

test("countClipboardTextLines：结尾换行会多出一行（行数 = 换行次数 + 1）", () => {
  assert.equal(countClipboardTextLines("a\n"), 2);
  assert.equal(countClipboardTextLines("a\r\n"), 2);
  assert.equal(countClipboardTextLines("\r\n"), 2);
  assert.equal(countClipboardTextLines("a\n\n"), 3);
  // 与上一组对照：只有换行符数量的差别，结果就变了
  assert.equal(countClipboardTextLines("a"), 1);
});

test("createClipboardTextAttachmentFilename：用本地时间按 YYYYMMDD-HHMMSS 补零", () => {
  assert.equal(
    createClipboardTextAttachmentFilename(new Date(2026, 0, 2, 3, 4, 5)),
    "pasted-text-20260102-030405.txt",
  );
  assert.equal(
    createClipboardTextAttachmentFilename(new Date(2026, 5, 7, 8, 9, 10)),
    "pasted-text-20260607-080910.txt",
  );
  assert.match(
    createClipboardTextAttachmentFilename(new Date()),
    /^pasted-text-\d{8}-\d{6}\.txt$/u,
  );
});

test("createClipboardTextAttachmentFilename：日期边界（年末最后一秒与双位分量）", () => {
  assert.equal(
    createClipboardTextAttachmentFilename(new Date(2026, 11, 31, 23, 59, 59)),
    "pasted-text-20261231-235959.txt",
  );
  // 个位数日期在年初，两位月份在年末，两侧都不能漏补零
  assert.equal(
    createClipboardTextAttachmentFilename(new Date(2026, 0, 1, 0, 0, 0)),
    "pasted-text-20260101-000000.txt",
  );
  assert.equal(
    createClipboardTextAttachmentFilename(new Date(2026, 9, 10, 12, 34, 56)),
    "pasted-text-20261010-123456.txt",
  );
});

test("basenameFromPath：Windows 反斜杠与 POSIX 斜杠都能取到文件名", () => {
  assert.equal(basenameFromPath("C:\\Users\\me\\notes.txt"), "notes.txt");
  assert.equal(basenameFromPath("a/b/c.txt"), "c.txt");
  assert.equal(basenameFromPath("\\\\server\\share\\file.md"), "file.md");
  assert.equal(basenameFromPath("a\\b/c.txt"), "c.txt");
  assert.equal(basenameFromPath("notes.txt"), "notes.txt");
});

test("basenameFromPath：结尾分隔符被忽略，二级扩展名原样保留", () => {
  assert.equal(basenameFromPath("dir/"), "dir");
  assert.equal(basenameFromPath("a/b/"), "b");
  assert.equal(basenameFromPath("/home/me/"), "me");
  assert.equal(basenameFromPath("a//b.txt"), "b.txt");
  assert.equal(basenameFromPath("a/b.tar.gz"), "b.tar.gz");
  assert.equal(basenameFromPath(".hidden"), ".hidden");
});

test("basenameFromPath：整串只有分隔符时回退成原字符串", () => {
  // 基准：正常情况下返回的确实是最后一段
  assert.equal(basenameFromPath("a/b/"), "b");
  // 负例：没有非空段可返回时，函数回退到入参本身，因此分隔符被原样带回
  assert.equal(basenameFromPath("/"), "/");
  assert.equal(basenameFromPath("//"), "//");
  assert.equal(basenameFromPath("\\"), "\\");
  assert.equal(basenameFromPath(""), "");
  assert.equal(basenameFromPath("C:\\"), "C:");
});

test("inferAttachmentMimeType：已知扩展名映射到对应 MIME 类型", () => {
  const expected: Array<[string, string]> = [
    ["notes.md", "text/markdown"],
    ["data.json", "application/json"],
    ["rows.csv", "text/csv"],
    ["logs.txt", "text/plain"],
    ["app.log", "text/plain"],
    ["shot.png", "image/png"],
    ["photo.jpg", "image/jpeg"],
    ["photo.jpeg", "image/jpeg"],
    ["anim.gif", "image/gif"],
    ["pic.webp", "image/webp"],
    ["icon.svg", "image/svg+xml"],
    ["clip.mp4", "video/mp4"],
    ["clip.m4v", "video/x-m4v"],
    ["clip.mov", "video/quicktime"],
    ["clip.webm", "video/webm"],
    ["clip.mkv", "video/x-matroska"],
    ["clip.avi", "video/x-msvideo"],
    ["doc.pdf", "application/pdf"],
  ];
  for (const [filename, mimeType] of expected) {
    assert.equal(inferAttachmentMimeType(filename), mimeType, filename);
  }
});

test("inferAttachmentMimeType：扩展名大小写不敏感", () => {
  assert.equal(inferAttachmentMimeType("NOTES.MD"), "text/markdown");
  assert.equal(inferAttachmentMimeType("photo.JPG"), "image/jpeg");
  assert.equal(inferAttachmentMimeType("Shot.PNG"), "image/png");
  // 未知扩展名即使大写也还是未知
  assert.equal(inferAttachmentMimeType("Report.DOC"), "application/octet-stream");
});

test("inferAttachmentMimeType：未知、缺失或被掩盖的扩展名回落到 application/octet-stream", () => {
  // 基准：命名带点的已知文件正常识别，负例不是因为「有空格」之类的外部原因失败
  assert.equal(inferAttachmentMimeType("my.notes.md"), "text/markdown");
  assert.equal(inferAttachmentMimeType("makefile"), "application/octet-stream");
  assert.equal(inferAttachmentMimeType("Dockerfile.dev"), "application/octet-stream");
  assert.equal(inferAttachmentMimeType("archive.tar.gz"), "application/octet-stream");
  assert.equal(inferAttachmentMimeType("notes.md.bak"), "application/octet-stream");
  assert.equal(inferAttachmentMimeType("file."), "application/octet-stream");
  assert.equal(inferAttachmentMimeType(""), "application/octet-stream");
});

test("isTextLikeAttachment：text 前缀的 mimeType 与源码类扩展名都算文本", () => {
  assert.equal(isTextLikeAttachment({ filename: "a.bin", mimeType: "text/plain" }), true);
  assert.equal(isTextLikeAttachment({ filename: "a.bin", mimeType: "text/x-custom" }), true);

  for (const filename of [
    "a.cjs",
    "a.conf",
    "a.cpp",
    "a.cs",
    "a.css",
    "a.go",
    "a.h",
    "a.hpp",
    "a.html",
    "a.ini",
    "a.java",
    "a.js",
    "a.json",
    "a.jsx",
    "a.log",
    "a.md",
    "a.mjs",
    "a.py",
    "a.rs",
    "a.sh",
    "a.sql",
    "a.toml",
    "a.ts",
    "a.tsx",
    "a.txt",
    "a.xml",
    "a.yaml",
    "a.yml",
  ]) {
    assert.equal(
      isTextLikeAttachment({ filename, mimeType: "application/octet-stream" }),
      true,
      filename,
    );
  }
});

test("isTextLikeAttachment：mimeType 为空时回退到按文件名推断", () => {
  // 基准：显式 text/ 仍为真
  assert.equal(isTextLikeAttachment({ filename: "a.txt", mimeType: "text/plain" }), true);
  assert.equal(isTextLikeAttachment({ filename: "a.md", mimeType: "" }), true);
  assert.equal(isTextLikeAttachment({ filename: "rows.csv", mimeType: "" }), true);
  // 推断不出文本的文件名仍然不算文本
  assert.equal(isTextLikeAttachment({ filename: "a.png", mimeType: "" }), false);
  assert.equal(isTextLikeAttachment({ filename: "a", mimeType: "" }), false);
  assert.equal(isTextLikeAttachment({ filename: "", mimeType: "" }), false);
  // mimeType 自己就说明是文本时，文件名可以缺席
  assert.equal(isTextLikeAttachment({ filename: "", mimeType: "text/plain" }), true);
});

test("isTextLikeAttachment：图片、视频、压缩包与 svg、pdf 都不算文本", () => {
  // 基准：同形状的文本文件名在同一个 mimeType 下为真
  assert.equal(
    isTextLikeAttachment({ filename: "a.md", mimeType: "application/octet-stream" }),
    true,
  );

  for (const item of [
    { filename: "a.png", mimeType: "image/png" },
    { filename: "a.png", mimeType: "" },
    { filename: "a.mp4", mimeType: "video/mp4" },
    { filename: "a.mov", mimeType: "video/quicktime" },
    { filename: "a.svg", mimeType: "image/svg+xml" },
    { filename: "a.pdf", mimeType: "application/pdf" },
    { filename: "a.zip", mimeType: "application/octet-stream" },
    { filename: "a.docx", mimeType: "application/octet-stream" },
    { filename: "a.exe", mimeType: "application/octet-stream" },
  ]) {
    assert.equal(isTextLikeAttachment(item), false, item.filename);
  }
});

test("isTextLikeAttachment：判据只看最后一段扩展名", () => {
  // 基准：普通源码名照常为真
  assert.equal(
    isTextLikeAttachment({ filename: "notes.txt", mimeType: "application/octet-stream" }),
    true,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "a.spec.ts", mimeType: "application/octet-stream" }),
    true,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "a.d.ts", mimeType: "application/octet-stream" }),
    true,
  );
  // 负例：文本扩展名在中间、末尾是别的后缀时不算文本
  assert.equal(
    isTextLikeAttachment({ filename: "report.csv.exe", mimeType: "application/octet-stream" }),
    false,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "a.md.bak", mimeType: "application/octet-stream" }),
    false,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "weird.python", mimeType: "application/octet-stream" }),
    false,
  );
});

test("isTextLikeAttachment：mimeType 前缀判断区分大小写，扩展名兜底不区分", () => {
  assert.equal(isTextLikeAttachment({ filename: "a.bin", mimeType: "text/plain" }), true);
  // 负例：未小写的 mimeType 不以 text/ 开头，且文件名也推断不出文本
  assert.equal(isTextLikeAttachment({ filename: "a.bin", mimeType: "TEXT/PLAIN" }), false);
  // 但扩展名兜底用的是 i 标志，大写扩展名照常为真
  assert.equal(
    isTextLikeAttachment({ filename: "a.TS", mimeType: "application/octet-stream" }),
    true,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "a.TSX", mimeType: "application/octet-stream" }),
    true,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "UPPER.CSV", mimeType: "application/octet-stream" }),
    true,
  );
  assert.equal(
    isTextLikeAttachment({ filename: "a.PNG", mimeType: "application/octet-stream" }),
    false,
  );
});

test("isTextLikeAttachment：显式非文本 mimeType 挡不住扩展名判真", () => {
  // 同一 mimeType 下，两个文件名给出相反结论：文件名确实是独立的判据
  assert.equal(isTextLikeAttachment({ filename: "a.png", mimeType: "image/png" }), false);
  assert.equal(isTextLikeAttachment({ filename: "a.md", mimeType: "image/png" }), true);
  assert.equal(isTextLikeAttachment({ filename: "a.ts", mimeType: "application/json" }), true);
});

test("formatAttachmentSize：1 MiB 以下按 KB 向上取整且不带小数点", () => {
  assert.equal(formatAttachmentSize(0), "0 KB");
  assert.equal(formatAttachmentSize(1), "1 KB");
  assert.equal(formatAttachmentSize(512), "1 KB");
  assert.equal(formatAttachmentSize(1023), "1 KB");
  assert.equal(formatAttachmentSize(1024), "1 KB");
  assert.equal(formatAttachmentSize(1025), "2 KB");
  assert.equal(formatAttachmentSize(1536), "2 KB");
  assert.equal(formatAttachmentSize(2047), "2 KB");
  assert.equal(formatAttachmentSize(2048), "2 KB");

  for (const size of [1, 1023, 1024, 1025, 1536, 2047, 1048575]) {
    assert.match(formatAttachmentSize(size), /^\d+ KB$/u, String(size));
  }
});

test("formatAttachmentSize：1 MiB 是切换到 MB 的临界点", () => {
  assert.equal(formatAttachmentSize(1048575), "1024 KB");
  assert.equal(formatAttachmentSize(1048576), "1.0 MB");
  assert.equal(formatAttachmentSize(1048577), "1.0 MB");
  assert.equal(formatAttachmentSize(1572864), "1.5 MB");
  assert.equal(formatAttachmentSize(5242880), "5.0 MB");
});

test("formatAttachmentSize：10 MB 是小数位数分界（低于它显示一位小数）", () => {
  assert.equal(formatAttachmentSize(9437184), "9.0 MB");
  assert.equal(formatAttachmentSize(10485759), "10.0 MB");
  assert.equal(formatAttachmentSize(10485760), "10 MB");
  assert.equal(formatAttachmentSize(104857600), "100 MB");
  assert.equal(formatAttachmentSize(1073741824), "1024 MB");

  for (const size of [1048576, 5242880, 9437184]) {
    assert.match(formatAttachmentSize(size), /^\d+\.\d MB$/u, String(size));
  }
});

test("formatAttachmentSize：负值不抛错，按现状输出（记录行为，非修复目标）", () => {
  // 基准：同样的数字形态、只是非负时输出正常
  assert.equal(formatAttachmentSize(0), "0 KB");
  assert.equal(formatAttachmentSize(1024), "1 KB");
  // 小于 1 KB 的负数经 Math.ceil 变成 -0，格式化后看起来是 0 KB
  assert.equal(formatAttachmentSize(-1), "0 KB");
  assert.equal(formatAttachmentSize(-1023), "0 KB");
  // 超过 1 KB 的负数会带负号
  assert.equal(formatAttachmentSize(-1024), "-1 KB");
  assert.equal(formatAttachmentSize(-1048576), "-1024 KB");
});
