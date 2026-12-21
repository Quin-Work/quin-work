import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { parse, stringify } from "yaml";

/**
 * GitHub Releases 更新清单的命名与资产地址修正。
 *
 * 1. electron-builder 在 macOS / Windows 上只按平台出清单（latest-mac.yml / latest.yml），
 *    同一 Release 里的多架构构建会互相覆盖，electron-updater 也会因此拿到另一架构的文件。
 *    这里按架构改名：macOS `latest-<arch>-mac.yml`、Windows `latest-<arch>.yml`，
 *    与客户端 `resolveGitHubUpdateChannel()`（channel = `latest-<arch>`）读取的文件名一致。
 * 2. GitHub 上传 Release 资产时会把文件名里的空格替换成点
 *    （实测 v2.2.0 的 `Quin Work-…zip` 存成 `Quin.Work-…zip`）。electron-updater 的
 *    GitHubProvider 会按清单里的 url 原样拼下载地址，所以清单内的 url/path 必须同步改成
 *    GitHub 上的实际文件名，否则更新下载 404。
 */
const UPDATE_METADATA_BY_OS = {
  darwin: { sourceName: "latest-mac.yml", targetName: (arch) => `latest-${arch}-mac.yml` },
  win32: { sourceName: "latest.yml", targetName: (arch) => `latest-${arch}.yml` },
};

const SUPPORTED_ARCHES = new Set(["arm64", "x64"]);

function normalizeOs(rawOs) {
  const value = String(rawOs ?? "").trim().toLowerCase();
  if (value === "mac" || value === "macos" || value === "darwin" || value === "osx") return "darwin";
  if (value === "win" || value === "windows" || value === "win32") return "win32";
  throw new Error(`Unsupported OS for GitHub update metadata: ${rawOs}`);
}

export function normalizeGitHubReleaseAssetName(fileName) {
  // 与 GitHub 上传 Release 资产时的文件名规范化保持一致（空格 → 点）。
  return fileName.replaceAll(" ", ".");
}

export function prepareGitHubUpdateMetadata({ outputDir, os, arch }) {
  const normalizedOs = normalizeOs(os);
  const spec = UPDATE_METADATA_BY_OS[normalizedOs];
  if (!spec) {
    throw new Error(`GitHub update metadata is not supported for OS: ${os}`);
  }
  if (!SUPPORTED_ARCHES.has(arch)) {
    throw new Error(`Unsupported arch for GitHub update metadata: ${arch}`);
  }

  const sourcePath = join(outputDir, spec.sourceName);
  if (!existsSync(sourcePath)) {
    throw new Error(`Missing electron-builder update metadata: ${sourcePath}`);
  }

  const info = parse(readFileSync(sourcePath, "utf8"));
  if (!info || typeof info !== "object" || Array.isArray(info)) {
    throw new Error(`Invalid update metadata content: ${sourcePath}`);
  }

  for (const file of Array.isArray(info.files) ? info.files : []) {
    if (file && typeof file.url === "string") {
      file.url = normalizeGitHubReleaseAssetName(file.url);
    }
  }
  if (typeof info.path === "string") {
    info.path = normalizeGitHubReleaseAssetName(info.path);
  }

  const targetPath = join(outputDir, spec.targetName(arch));
  writeFileSync(targetPath, stringify(info), "utf8");
  rmSync(sourcePath, { force: true });
  return targetPath;
}

function readCliArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg?.startsWith("--")) continue;
    const key = arg.slice(2);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }
    args[key] = value;
    index += 1;
  }
  return args;
}

const entryHref = process.argv[1] ? pathToFileURL(process.argv[1]).href : null;
if (entryHref === import.meta.url) {
  const args = readCliArgs(process.argv.slice(2));
  if (!args["output-dir"]) {
    throw new Error("--output-dir is required");
  }
  const targetPath = prepareGitHubUpdateMetadata({
    outputDir: args["output-dir"],
    os: args.os,
    arch: args.arch,
  });
  process.stdout.write(`[update-metadata] wrote ${targetPath}\n`);
}
