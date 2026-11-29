/**
 * 设计工具写回源码的服务层语义（`IFileService.readDesignSourceFile` / `writeDesignSourceFile`）：
 *
 * - 只接受 HTML 源码，且必须能无损往返 UTF-8（否则改一个数值会把全文非 ASCII 字符写成 U+FFFD）；
 * - 「读、比较、写」必须在同一把锁里，否则两个 tab 同时提交时都能通过比较，后写的覆盖先写的。
 */

import { mkdtemp, rm, writeFile as fsWriteFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFileService } from "../src/file/fileService.js";

let root: string;
let service: ReturnType<typeof createFileService>;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "quin-design-src-"));
  service = createFileService();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("design source file — 读取", () => {
  it("读回 HTML 原文", async () => {
    const path = join(root, "page.html");
    await fsWriteFile(path, "<p>你好</p>", "utf-8");

    await expect(service.readDesignSourceFile({ path })).resolves.toEqual({
      content: "<p>你好</p>",
    });
  });

  it("拒绝非 HTML 扩展名", async () => {
    const path = join(root, "notes.txt");
    await fsWriteFile(path, "hi", "utf-8");

    await expect(service.readDesignSourceFile({ path })).rejects.toThrow(/HTML/);
  });

  it("拒绝无法无损解码的 UTF-8", async () => {
    const path = join(root, "gbk.html");
    // 0xC4 0xE3 是 GBK 的「你」，不是合法 UTF-8 序列。
    await fsWriteFile(path, Buffer.from([0xc4, 0xe3]));

    await expect(service.readDesignSourceFile({ path })).rejects.toThrow(/UTF-8/);
  });
});

describe("design source file — 写回", () => {
  it("内容与 expectedContent 不一致时不覆盖", async () => {
    const path = join(root, "page.html");
    await fsWriteFile(path, "<p>v1</p>", "utf-8");

    await expect(
      service.writeDesignSourceFile({ path, expectedContent: "<p>v0</p>", content: "<p>v2</p>" }),
    ).resolves.toEqual({ written: false });
    await expect(service.readDesignSourceFile({ path })).resolves.toEqual({ content: "<p>v1</p>" });
  });

  it("一致时写回新内容", async () => {
    const path = join(root, "page.html");
    await fsWriteFile(path, "<p>v1</p>", "utf-8");

    await expect(
      service.writeDesignSourceFile({ path, expectedContent: "<p>v1</p>", content: "<p>v2</p>" }),
    ).resolves.toEqual({ written: true });
    await expect(service.readDesignSourceFile({ path })).resolves.toEqual({ content: "<p>v2</p>" });
  });

  it("并发提交同一 expectedContent 时只有一个成功（按文件串行）", async () => {
    const path = join(root, "page.html");
    await fsWriteFile(path, "<p>v1</p>", "utf-8");

    const results = await Promise.all([
      service.writeDesignSourceFile({ path, expectedContent: "<p>v1</p>", content: "<p>a</p>" }),
      service.writeDesignSourceFile({ path, expectedContent: "<p>v1</p>", content: "<p>b</p>" }),
    ]);

    expect(results.filter((result) => result.written)).toHaveLength(1);
    const finalContent = (await service.readDesignSourceFile({ path })).content;
    expect(["<p>a</p>", "<p>b</p>"]).toContain(finalContent);
  });
});
