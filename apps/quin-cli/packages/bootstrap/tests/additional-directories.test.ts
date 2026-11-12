import { mkdtemp, mkdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { buildEnvInfoSection } from "@quin/core";
import { createNodeSkillAdapter } from "@quin/adapters/skills";
import { loadQuinAgentProfiles } from "../src/subagents.js";

/**
 * 附加工作目录（additionalDirectories）不是权限层，语义只有两处可观测量：
 * ①环境 prompt 的静态列表；②skill/agent 的发现根（以 basename 作 namespace）。
 */
it("附加目录同时进入环境 prompt 与 skill/agent 发现根", async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "quin-additional-directories-")));
  const workspace = join(root, "workspace");
  const dependency = join(root, "shared-lib");
  const home = join(root, "home");

  try {
    // 附加目录里各放一个 skill 与一个 agent profile；主工作区保持空。
    await mkdir(join(workspace, ".quin", "skills"), { recursive: true });
    await mkdir(join(dependency, ".quin", "skills", "dep-skill"), { recursive: true });
    await mkdir(join(dependency, ".quin", "agents"), { recursive: true });
    await writeFile(
      join(dependency, ".quin", "skills", "dep-skill", "SKILL.md"),
      ["---", "name: dep-skill", "description: Skill from an additional directory", "---", ""].join(
        "\n",
      ),
    );
    await writeFile(
      join(dependency, ".quin", "agents", "dep-reviewer.md"),
      [
        "---",
        "name: dep-reviewer",
        "description: Reviewer from an additional directory",
        "---",
        "",
      ].join("\n"),
    );

    const envInfo = {
      cwd: workspace,
      platform: "linux",
      shell: "bash",
      osVersion: "test-os",
      nodeVersion: "v24.0.0",
      isGitRepository: false,
    };
    const withDirectories = buildEnvInfoSection(envInfo, undefined, [dependency]);
    expect(withDirectories.content).toContain("- Additional working directories:");
    expect(withDirectories.content).toContain(`  - ${dependency}`);
    // 没传附加目录时不渲染该段，避免空标题污染 prompt。
    expect(buildEnvInfoSection(envInfo).content).not.toContain("- Additional working directories:");

    const skills = await createNodeSkillAdapter({
      additionalDirectories: [dependency],
      homeDirectory: home,
    }).discoverSkills({ workingDirectory: workspace });
    expect(skills.skills.map((skill) => skill.qualifiedName)).toContain("shared-lib/dep-skill");

    const agents = await loadQuinAgentProfiles({
      additionalDirectories: [dependency],
      storageRoot: join(root, "storage"),
      workingDirectory: workspace,
    });
    expect(agents.profiles.map((profile) => profile.name)).toContain("shared-lib/dep-reviewer");
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
