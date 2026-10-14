import assert from "node:assert/strict";
import test from "node:test";
import {
  buildToolArtifactUri,
  isToolArtifactId,
  parseToolArtifactFileName,
  resolveToolArtifactSessionDir,
  sanitizeToolArtifactPathSegment,
  TOOL_ARTIFACT_LIST_MAX,
} from "@quin/shared/tool-artifacts";

/**
 * 工具产物的落盘布局与引用格式（FR-20 的产物清单）。
 *
 * 这层是**写方与读方共用的一份约定**，所以断言的重点不是"能解析"，而是：
 * 1. toolCallId 自带横线时**也必须解析对**（按 `-` 分段取第几段在真数据上会崩）；
 * 2. 目录名白名单化对**路径分隔符两种风格**都成立（Windows 与 POSIX 各一套）；
 * 3. uri 构造与"会话作用域"一致（读方靠它回读字节）。
 */

const ID = "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3301";

test("从文件名取 id：toolCallId 自带横线也能取对", () => {
  assert.equal(parseToolArtifactFileName(`${ID}.json`), ID);
  assert.equal(parseToolArtifactFileName(`call-abc-123-${ID}.png`), ID);
  assert.equal(parseToolArtifactFileName(`generate_image_1-${ID}`), ID);
});

test("非产物文件名与假 id 一律 null（目录里可能有别的文件）", () => {
  for (const name of ["README.md", "tool-result-not-a-uuid.json", ".DS_Store", ""]) {
    assert.equal(parseToolArtifactFileName(name), null, `${name} 不该被认成产物`);
  }
  assert.equal(isToolArtifactId("tool-result-not-a-uuid"), false);
  assert.equal(isToolArtifactId(ID.toUpperCase()), true);
});

test("会话目录：正斜杠与反斜杠两种根都能拼，且片段被白名单化", () => {
  assert.equal(
    resolveToolArtifactSessionDir("/data/cli/artifacts", "sess_1"),
    "/data/cli/artifacts/sess_1",
  );
  // 末尾分隔符不该拼出双斜杠。
  assert.equal(
    resolveToolArtifactSessionDir("/data/cli/artifacts/", "sess_1"),
    "/data/cli/artifacts/sess_1",
  );
  assert.equal(
    resolveToolArtifactSessionDir("C:\\data\\cli\\artifacts", "sess_1"),
    "C:\\data\\cli\\artifacts\\sess_1",
  );
  // 会话 id 里的路径分隔符与奇怪字符被替换（防目录穿越）。
  assert.equal(sanitizeToolArtifactPathSegment("../etc/passwd"), ".._etc_passwd");
  assert.equal(resolveToolArtifactSessionDir("/root", "../x"), "/root/.._x");
});

test("uri：会话作用域 + 两端都编码", () => {
  assert.equal(buildToolArtifactUri("session/1", ID), `quin-artifact://session%2F1/${ID}`);
});

test("硬上限是个正数且被导出（读方与写方读同一个数）", () => {
  assert.ok(TOOL_ARTIFACT_LIST_MAX > 0);
});
