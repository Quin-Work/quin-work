import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { collectSeaOfficialPluginAssets, officialSeaPlugins } from "../scripts/sea-official-plugin-assets.mjs";

test("includes the document LibreOffice launcher in official SEA assets", async () => {
  const stagingDirectory = await mkdtemp(join(tmpdir(), "quin-sea-document-agent-"));
  const root = join(import.meta.dirname, "../../..");

  try {
    const { manifest } = await collectSeaOfficialPluginAssets({
      root,
      stagingDirectory,
    });
    assert.equal(
      manifest.plugins.some((plugin) => plugin.name === "document-skills"),
      false,
    );
    for (const [name, skill, version] of [
      ["documents", "docx", "0.3.0"],
      ["pdf", "pdf", "0.3.0"],
      ["presentations", "pptx", "0.3.0"],
      ["spreadsheets", "xlsx", "0.3.0"],
    ]) {
      const plugin = manifest.plugins.find((plugin) => plugin.name === name);
      assert.ok(plugin, `missing ${name} SEA manifest entry`);
      assert.equal(plugin.version, version);
      // 0.2.x 起插件带查看面板：viewer 技能必须随 SEA 资产进入；
      // dist 产物只在 requireRuntime 分支校验（干净检出未构建 dist 时本用例仍应通过）。
      // 四包随包分发同一份 LibreOffice 启动器与隔离 profile：缺任一项运行时都会静默失效，
      // 因此与 viewer 技能一起固化在 SEA 资产里。
      for (const path of [
        `skills/${skill}/SKILL.md`,
        `skills/${skill}-viewer/SKILL.md`,
        "scripts/quin_libreoffice.py",
        "scripts/libreoffice-profile/user/basic/Standard/Quin.xba",
        "scripts/libreoffice-profile/user/registrymodifications.xcu",
      ])
        assert.ok(
          plugin.files.some((file) => file.path === path),
          `${name}: ${path}`,
        );
    }
    const creator = manifest.plugins.find((plugin) => plugin.name === "plugin-creator");
    assert.ok(creator, "missing plugin-creator SEA manifest entry");
    for (const path of [
      ".quin-plugin/plugin.json",
      "skills/plugin-creator/SKILL.md",
      "skills/plugin-creator/scripts/create-basic-plugin.mjs",
      "skills/plugin-creator/scripts/marketplace-files.mjs",
      "skills/plugin-creator/scripts/upsert-dev-marketplace.mjs",
      "skills/plugin-creator/scripts/scaffold-files.mjs",
      "skills/plugin-creator/scripts/validate-plugin.mjs",
      "skills/plugin-creator/references/plugin-json-spec.md",
      "skills/plugin-creator/references/installing-and-updating.md",
    ])
      assert.ok(
        creator.files.some((file) => file.path === path),
        `missing ${path}`,
      );
  } finally {
    await rm(stagingDirectory, { force: true, recursive: true });
  }
});

test("rejects an incomplete documents SEA seed", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-sea-document-agent-missing-"));
  const root = join(directory, "root");
  const stagingDirectory = join(directory, "staging");

  try {
    // 采集按 officialSeaPlugins 顺序逐项校验：先为其它插件补齐 manifest 与 seed 资产，
    // 失败点才会收敛到 documents（否则会先在 visualize 上报缺失 manifest）。
    // requireRuntime 缺省为 false，runtime 产物不在本用例的校验范围。
    for (const plugin of officialSeaPlugins) {
      if (plugin.name === "documents") continue;
      const prefix = plugin.rootPath.replaceAll("\\", "/");
      await writeTestFile(root, `${prefix}/.quin-plugin/plugin.json`, "{}");
      for (const path of plugin.requiredSeedPaths ?? [])
        await writeTestFile(root, `${prefix}/${path}`, "");
    }
    await writeTestFile(root, "packages/documents-plugin/.quin-plugin/plugin.json", "{}");

    await assert.rejects(
      collectSeaOfficialPluginAssets({ root, stagingDirectory }),
      /Missing documents required seed asset.*skills[/\\]docx[/\\]SKILL\.md/u,
    );
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

async function writeTestFile(root, relativePath, content) {
  const filePath = join(root, ...relativePath.split("/"));
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, content, "utf8");
}
