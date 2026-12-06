import { describe, expect, it } from "vitest";
import type { SkillLoadOutcome, SkillMetadata } from "@quin/contracts";
import type { RuntimeAttachmentEntry, RuntimeMessageEntry } from "../agent/message-history.js";
import { collectSkillsListingAttachment } from "./listing.js";
import { parseSkillsListingDelta } from "./listing-metadata.js";

/**
 * skill 增量列表的契约：只追加、不改写、没有 Skill 工具就不发。
 *
 * 这几条错了的后果分别是——打开的会话看不到新 skill、已发送的历史被改写导致 prompt cache
 * 整体失效、以及子代理里出现一份调不动的列表。
 */
function skill(name: string, extra: Partial<SkillMetadata> = {}): SkillMetadata {
  return {
    name,
    description: `${name} 的描述`,
    path: `/skills/${name}/SKILL.md`,
    directory: `/skills/${name}`,
    rootPath: "/skills",
    scope: "user",
    source: "user",
    safeToAutoLoad: true,
    frontmatterKeys: [],
    ...extra,
  } as SkillMetadata;
}

function outcome(skills: SkillMetadata[]): SkillLoadOutcome {
  return { skills, diagnostics: [], totalDiscovered: skills.length };
}

const skillTool = [{ name: "Skill" }];

function attachmentEntry(
  content: string,
  metadata: RuntimeAttachmentEntry["metadata"],
): RuntimeMessageEntry {
  return { kind: "attachment", content, metadata } as RuntimeAttachmentEntry;
}

describe("collectSkillsListingAttachment", () => {
  it("没有 Skill 工具时不公告", () => {
    const result = collectSkillsListingAttachment({
      outcome: outcome([skill("alpha")]),
      entries: [],
      tools: [{ name: "Read" }],
    });
    expect(result).toBeUndefined();
  });

  it("首次公告列出全部行，指纹与名称等长且唯一", () => {
    const result = collectSkillsListingAttachment({
      outcome: outcome([skill("beta"), skill("alpha")]),
      entries: [],
      tools: skillTool,
    });
    expect(result?.metadata.source).toBe("skills_listing");
    const delta = parseSkillsListingDelta(result?.metadata.skillsListingDelta);
    expect(delta?.names).toEqual(["alpha", "beta"]);
    expect(delta?.fingerprints).toHaveLength(2);
    expect(new Set(delta?.fingerprints).size).toBe(2);
    expect(result?.content).toContain("alpha");
  });

  it("历史里已公告的指纹不再重复公告", () => {
    const first = collectSkillsListingAttachment({
      outcome: outcome([skill("alpha")]),
      entries: [],
      tools: skillTool,
    })!;
    const second = collectSkillsListingAttachment({
      outcome: outcome([skill("alpha")]),
      entries: [attachmentEntry(first.content, first.metadata)],
      tools: skillTool,
    });
    expect(second).toBeUndefined();
  });

  it("只追加新增或内容变化的行", () => {
    const first = collectSkillsListingAttachment({
      outcome: outcome([skill("alpha")]),
      entries: [],
      tools: skillTool,
    })!;
    const second = collectSkillsListingAttachment({
      // alpha 描述变了 → 新指纹；再加一个新的 beta。
      outcome: outcome([skill("alpha", { description: "改过的描述" }), skill("beta")]),
      entries: [attachmentEntry(first.content, first.metadata)],
      tools: skillTool,
    })!;
    const delta = parseSkillsListingDelta(second.metadata.skillsListingDelta);
    expect(delta?.names).toEqual(["alpha", "beta"]);
  });

  it("同名同内容的重复行只公告一次（恢复要求指纹唯一）", () => {
    const duplicated = skill("alpha");
    const result = collectSkillsListingAttachment({
      outcome: outcome([duplicated, { ...duplicated }]),
      entries: [],
      tools: skillTool,
    })!;
    expect(parseSkillsListingDelta(result.metadata.skillsListingDelta)?.fingerprints).toHaveLength(1);
  });

  it("空目录不公告", () => {
    expect(
      collectSkillsListingAttachment({ outcome: outcome([]), entries: [], tools: skillTool }),
    ).toBeUndefined();
  });
});

describe("parseSkillsListingDelta", () => {
  it("只接受等长且指纹唯一的字符串数组", () => {
    expect(parseSkillsListingDelta({ names: ["a"], fingerprints: ["f1"] })).toEqual({
      names: ["a"],
      fingerprints: ["f1"],
    });
    expect(parseSkillsListingDelta({ names: ["a", "b"], fingerprints: ["f1"] })).toBeUndefined();
    expect(parseSkillsListingDelta({ names: ["a", "b"], fingerprints: ["f1", "f1"] })).toBeUndefined();
    expect(parseSkillsListingDelta({ names: [1], fingerprints: ["f1"] })).toBeUndefined();
    expect(parseSkillsListingDelta(null)).toBeUndefined();
  });
});
