import assert from "node:assert/strict";
import test from "node:test";
import {
  formatHostBytes,
  presentHostFacts,
  type HostFactsPresentationCopy,
} from "../src/settings/hostFactsPresentation.js";

/**
 * 宿主事实的展示格式化（沙箱副本占用、本地工作流模板存在性）。
 *
 * 最要紧的一条：**拿不到事实（null）与真的有零份必须给出不同结果**——
 * 把前者显示成后者，用户会以为自己的副本被清空了。
 */

const copy: HostFactsPresentationCopy = {
  copies: ({ count, humanBytes, staleCount }) => `${count} 份，共 ${humanBytes}，${staleCount} 份过期`,
  copiesEmpty: "还没有沙箱工作副本",
  workflowImage: ({ exists, path }) => (exists ? `图像模板已就位：${path}` : `图像模板缺失：${path}`),
  workflowVideo: ({ exists, path }) => (exists ? `视频模板已就位：${path}` : `视频模板缺失：${path}`),
};

const facts = (overrides: {
  count?: number;
  staleCount?: number;
  totalBytes?: number;
  image?: boolean;
  video?: boolean;
}) => ({
  sandboxCopies: {
    count: overrides.count ?? 0,
    rootDir: "C:/root/cli/sandbox",
    staleCount: overrides.staleCount ?? 0,
    totalBytes: overrides.totalBytes ?? 0,
  },
  workflows: {
    image: { exists: overrides.image ?? false, path: "C:/root/cli/comfyui/workflow.json" },
    video: { exists: overrides.video ?? false, path: "C:/root/cli/comfyui/video-workflow.json" },
  },
});

test("拿不到事实：三行都是 null（整块不渲染），且不谎报“缺失”", () => {
  const presented = presentHostFacts(null, copy);
  assert.equal(presented.sandboxCopies, null);
  assert.equal(presented.workflowImage, null);
  assert.equal(presented.workflowVideo, null);
  // "看不到"不该被当成"模板缺失"而弹出"还差一步"。
  assert.equal(presented.imageWorkflowMissing, false);
});

test("真的有零份副本：显示“还没有”，与 null 不同", () => {
  const presented = presentHostFacts(facts({}) as never, copy);
  assert.equal(presented.sandboxCopies, "还没有沙箱工作副本");
  // 图像模板确实缺失 → 该提示"还差一步"。
  assert.equal(presented.imageWorkflowMissing, true);
  assert.match(presented.workflowImage ?? "", /模板缺失/u);
});

test("有副本：显示份数、人类可读体积与过期数", () => {
  const presented = presentHostFacts(
    facts({ count: 3, staleCount: 1, totalBytes: 2.5 * 1024 * 1024 }) as never,
    copy,
  );
  assert.equal(presented.sandboxCopies, "3 份，共 2.5 MiB，1 份过期");
});

test("模板各自独立：图像在、视频缺 → 两行分别如实说", () => {
  const presented = presentHostFacts(facts({ image: true }) as never, copy);
  assert.match(presented.workflowImage ?? "", /已就位/u);
  assert.match(presented.workflowVideo ?? "", /缺失/u);
  assert.equal(presented.imageWorkflowMissing, false);
});

test("字节格式化与 CLI 同口径（1024 进制、一位小数）", () => {
  assert.equal(formatHostBytes(0), "0 B");
  assert.equal(formatHostBytes(1023), "1023 B");
  assert.equal(formatHostBytes(1024), "1.0 KiB");
  assert.equal(formatHostBytes(1536), "1.5 KiB");
  assert.equal(formatHostBytes(5 * 1024 * 1024 * 1024), "5.0 GiB");
});
