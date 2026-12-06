#!/usr/bin/env node
/**
 * 文档插件统一 LibreOffice 启动器门禁：四份 `quin_libreoffice.py` 与 `libreoffice-profile/`
 * 必须文件名与字节完全一致。
 *
 * 为什么必须一致：四个插件各自随包分发启动器，任一包漏改就会出现「同一个宏名/同一份 profile
 * 在不同插件里行为不同」，而只看单个包根本发现不了。上游用同一份脚本做同样的事，
 * 这里按 Quin 的目录布局重写（`apps/quin-cli/packages`）。
 */
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root =
  process.argv[2] || fileURLToPath(new URL("../apps/quin-cli/packages", import.meta.url));
const LAUNCHER = "quin_libreoffice.py";
const PROFILE = "libreoffice-profile";
const PLUGINS = ["pdf", "presentations", "spreadsheets"];

async function files(directory, relative = "") {
  const found = [];
  for (const item of await readdir(join(directory, relative), { withFileTypes: true })) {
    const path = join(relative, item.name);
    if (item.isDirectory()) found.push(...(await files(directory, path)));
    else if (item.isFile()) found.push(path);
    else throw new Error(`Unexpected launcher profile entry: ${path}`);
  }
  return found.sort();
}

try {
  const reference = resolve(root, "documents-plugin/scripts");
  const expected = await files(join(reference, PROFILE));
  for (const name of PLUGINS) {
    const target = resolve(root, `${name}-plugin/scripts`);
    const actual = await files(join(target, PROFILE));
    if (JSON.stringify(actual) !== JSON.stringify(expected))
      throw new Error(`${name}: profile file set differs`);
    for (const file of [LAUNCHER, ...expected.map((path) => join(PROFILE, path))]) {
      const [a, b] = await Promise.all([
        readFile(join(reference, file)),
        readFile(join(target, file)),
      ]);
      if (!a.equals(b)) throw new Error(`${name}: ${file} differs`);
    }
  }
  process.stdout.write("Document LibreOffice launchers and profiles are identical.\n");
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
