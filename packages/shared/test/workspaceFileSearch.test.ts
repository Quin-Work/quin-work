import assert from "node:assert/strict";
import test from "node:test";
import {
  WORKSPACE_FILE_SEARCH_DISPLAY_CAP,
  filterWorkspaceFileSearchCandidates,
  getWorkspaceFileSearchCandidateScore,
  hasWorkspaceFileSearchQuery,
  mapWorkspaceFileEntriesToSearchCandidates,
  scoreWorkspaceFileFuzzyMatch,
  type WorkspaceFileSearchCandidate,
} from "../src/workspaceFileSearch.js";
import type { WorkspaceFileEntry } from "../src/protocol.js";

/**
 * 工作区文件搜索的打分与过滤（FR-4/FR-13 的纯逻辑面）。
 *
 * 打分有三档且**档位之间有量级差**：前缀（0 起）、子串（100 起）、子序列（200 起）。
 * 三档的相对顺序是产品语义（"开头就是它"要排在"中间夹着它"前面），
 * 所以断言直接钉相对顺序，而不是钉某个具体数字——数字是实现细节，顺序是契约。
 */

function candidate(relativePath: string, type: WorkspaceFileEntry["type"] = "file") {
  const name = relativePath.split("/").pop() ?? relativePath;
  const entry = {
    name,
    path: `/ws/${relativePath}`,
    relativePath,
    type,
  } as WorkspaceFileEntry;
  return mapWorkspaceFileEntriesToSearchCandidates([entry])[0] as WorkspaceFileSearchCandidate;
}

test("查询判空：纯空白不算有查询（否则会触发一次全量模糊匹配）", () => {
  assert.equal(hasWorkspaceFileSearchQuery(""), false);
  assert.equal(hasWorkspaceFileSearchQuery("   "), false);
  assert.equal(hasWorkspaceFileSearchQuery("\t\n"), false);
  assert.equal(hasWorkspaceFileSearchQuery("a"), true);
});

test("打分：空文本不可匹配，空查询得 0（不是 null）", () => {
  assert.equal(scoreWorkspaceFileFuzzyMatch("", "x"), null);
  assert.equal(scoreWorkspaceFileFuzzyMatch("   ", "x"), null);
  assert.equal(scoreWorkspaceFileFuzzyMatch("anything", ""), 0);
  assert.equal(scoreWorkspaceFileFuzzyMatch("anything", "   "), 0);
});

test("打分三档的相对顺序：前缀 < 子串 < 子序列（越小越好）", () => {
  const prefix = scoreWorkspaceFileFuzzyMatch("index.ts", "index");
  const substring = scoreWorkspaceFileFuzzyMatch("my-index.ts", "index");
  const subsequence = scoreWorkspaceFileFuzzyMatch("i-n-d-e-x.ts", "index");

  assert.notEqual(prefix, null);
  assert.notEqual(substring, null);
  assert.notEqual(subsequence, null);
  assert.equal(prefix! < substring!, true, `前缀应优于子串：${prefix} vs ${substring}`);
  assert.equal(substring! < subsequence!, true, `子串应优于子序列：${substring} vs ${subsequence}`);
});

test("打分：子串档内越靠前越好（100 + 出现位置）", () => {
  const earlier = scoreWorkspaceFileFuzzyMatch("a-index.ts", "index");
  const later = scoreWorkspaceFileFuzzyMatch("aaaa-index.ts", "index");
  assert.equal(earlier! < later!, true);
});

test("打分：完全不匹配（缺字符或顺序不对）返回 null", () => {
  assert.equal(scoreWorkspaceFileFuzzyMatch("readme.md", "zzz"), null);
  // 顺序不对：子序列要求按 query 的字符顺序出现。
  assert.equal(scoreWorkspaceFileFuzzyMatch("abc", "cba"), null);
});

test("打分大小写与首尾空白归一：FileIndex 与 fileindex 同分", () => {
  assert.equal(
    scoreWorkspaceFileFuzzyMatch("FileIndex.ts", "fileindex"),
    scoreWorkspaceFileFuzzyMatch("  fileindex.ts  ", "FILEINDEX"),
  );
});

test("候选打分：文件名命中优于只在路径里命中（同一 query）", () => {
  // 名字命中：query 是文件名的前缀。
  const byName = getWorkspaceFileSearchCandidateScore(candidate("src/util/index.ts"), "index");
  // 路径命中：文件名里**不含** query 的字符序列（helper.ts 里 "src" 对不上，
  // 因为 s 在 r 之后），只有目录段能命中。
  const byPath = getWorkspaceFileSearchCandidateScore(candidate("src/app/helper.ts"), "src");

  assert.notEqual(byName, null);
  assert.notEqual(byPath, null);
  // 名字命中拿的是 nameScore（0 档），只在路径里命中走的是更高档位。
  assert.equal(byName! < byPath!, true, `名字命中应更优：${byName} vs ${byPath}`);
  // 反向确认：这个名字确实不匹配该 query（否则这条用例只是在测"两处都命中"）。
  assert.equal(scoreWorkspaceFileFuzzyMatch("helper.ts", "src"), null);
});

test("候选打分：跨目录段的子序列仍能被路径档捞到（keywords 档的意义）", () => {
  const crossSegment = getWorkspaceFileSearchCandidateScore(
    candidate("src/app-shell/canvas/index.ts"),
    "asc",
  );
  assert.notEqual(crossSegment, null);
});

test("候选打分：空查询一律 0（列表按默认顺序展示时不做区分）", () => {
  assert.equal(getWorkspaceFileSearchCandidateScore(candidate("a.ts"), ""), 0);
  assert.equal(getWorkspaceFileSearchCandidateScore(candidate("a.ts"), "   "), 0);
});

test("过滤：空查询 + 默认 → 目录排在同名文件之后，且保持原有相对顺序", () => {
  const dir = candidate("src", "directory");
  const fileA = candidate("a.ts");
  const fileB = candidate("b.ts");
  const result = filterWorkspaceFileSearchCandidates([dir, fileA, fileB], "");

  assert.deepEqual(
    result.map((entry) => entry.relativePath),
    ["a.ts", "b.ts", "src"],
  );
});

test("过滤：空查询 + requireQuery → 空数组（调用方明确表示「没查询就别列」）", () => {
  const result = filterWorkspaceFileSearchCandidates([candidate("a.ts")], "  ", {
    requireQuery: true,
  });
  assert.deepEqual(result, []);
});

test("过滤：limit 生效，且 0 与负数都归一成空数组（不出现负数 slice 的怪异行为）", () => {
  const candidates = [candidate("a.ts"), candidate("b.ts"), candidate("c.ts")];
  assert.equal(filterWorkspaceFileSearchCandidates(candidates, "", { limit: 2 }).length, 2);
  assert.deepEqual(filterWorkspaceFileSearchCandidates(candidates, "", { limit: 0 }), []);
  assert.deepEqual(filterWorkspaceFileSearchCandidates(candidates, "", { limit: -3 }), []);
});

test("过滤：有查询时按分数从优到劣，前缀命中排在子串命中之前", () => {
  const result = filterWorkspaceFileSearchCandidates(
    [candidate("my-index.ts"), candidate("index.ts")],
    "index",
  );
  assert.equal(result[0]?.relativePath, "index.ts");
});

test("过滤：不匹配的候选被完全剔除（不是排在后面）", () => {
  const result = filterWorkspaceFileSearchCandidates([candidate("readme.md")], "zzz");
  assert.deepEqual(result, []);
});

test("过滤：limit 取的是**最优的前 N 条**，不是原顺序的前 N 条", () => {
  const result = filterWorkspaceFileSearchCandidates(
    [candidate("my-index.ts"), candidate("index.ts"), candidate("another-index.ts")],
    "index",
    { limit: 1 },
  );
  assert.equal(result.length, 1);
  assert.equal(result[0]?.relativePath, "index.ts");
});

test("展示上限是个有限正整数（无限会让大仓库把内存吃满）", () => {
  assert.equal(Number.isFinite(WORKSPACE_FILE_SEARCH_DISPLAY_CAP), true);
  assert.equal(WORKSPACE_FILE_SEARCH_DISPLAY_CAP > 0, true);
});
