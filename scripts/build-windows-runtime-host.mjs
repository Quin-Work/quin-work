import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Windows 进程工具集的构建链：同一份 CMake 源码目录产出多个独立可执行文件。
//   - quin-runtime-host：CLI 进程组 Job 托管主程序（services/windows-runtime-host 消费）。
//   - quin-update-signature：更新安装包验签器（主进程在退出前唯一验签关口调用）。
//   - quin-installer-process-helper：安装器按路径核验并关闭旧版本进程（现由 C# 构建，不在此链路）。
// 各自记录源码摘要，改一个不会无谓触发另一个重编。
const root = resolve(import.meta.dirname, "..");
const source = join(root, "scripts/windows-runtime-host");
const INSTALLER_HELPER_TARGET = "quin-installer-process-helper";
const INSTALLER_HELPER_FILE = `${INSTALLER_HELPER_TARGET}.exe`;
const RUNTIME_HOST_TARGET = "quin-runtime-host";
const RUNTIME_HOST_FILE = `${RUNTIME_HOST_TARGET}.exe`;
const UPDATE_SIGNATURE_TARGET = "quin-update-signature";
const UPDATE_SIGNATURE_FILE = `${UPDATE_SIGNATURE_TARGET}.exe`;
/** 安装包验签器文件名；electron-builder 用它定位 bundled-tools 下的预编译产物。 */
export const windowsUpdateSignatureFilename = UPDATE_SIGNATURE_FILE;
const INSTALLER_HELPER_SOURCES = ["installer-process-helper.cpp", "CMakeLists.txt"];
const RUNTIME_HOST_SOURCES = ["main.cpp", "CMakeLists.txt"];
const UPDATE_SIGNATURE_SOURCES = ["update-signature.cpp", "CMakeLists.txt"];

export function resolveRuntimeHostBuild(
  arch,
  hostPlatform = process.platform,
  compiler = process.env.QUIN_WINDOWS_CXX,
) {
  if (arch !== "x64" && arch !== "arm64")
    throw new Error(`Unsupported Windows runtime tool architecture: ${arch}`);
  // 不写死 VS 版本：CMake 会选本机默认的 Visual Studio 生成器（2022 / 2026 都编同一份源码）。
  // 需要固定工具链时用 QUIN_WINDOWS_CMAKE_GENERATOR 显式指定。
  const visualStudioGenerator = process.env.QUIN_WINDOWS_CMAKE_GENERATOR?.trim();
  return {
    configureArgs:
      hostPlatform === "win32"
        ? [
            ...(visualStudioGenerator ? ["-G", visualStudioGenerator] : []),
            "-A",
            arch === "arm64" ? "ARM64" : "x64",
          ]
        : [
            "-DCMAKE_SYSTEM_NAME=Windows",
            `-DCMAKE_CXX_COMPILER=${compiler || (arch === "arm64" ? "aarch64-w64-mingw32-clang++" : "x86_64-w64-mingw32-g++")}`,
          ],
  };
}

export function verifyRuntimeHostPe(bytes, arch) {
  const header = bytes.length >= 64 ? bytes.readUInt32LE(60) : -1;
  if (
    bytes.toString("ascii", 0, 2) !== "MZ" ||
    header < 0 ||
    header + 6 > bytes.length ||
    bytes.toString("ascii", header, header + 4) !== "PE\0\0"
  ) {
    throw new Error("Invalid Windows runtime tool PE binary");
  }
  if (bytes.readUInt16LE(header + 4) !== (arch === "arm64" ? 0xaa64 : 0x8664))
    throw new Error("Windows runtime tool architecture mismatch");
}

async function sourceDigest(names) {
  const hash = createHash("sha256");
  for (const name of names) hash.update(await readFile(join(source, name)));
  return hash.digest("hex");
}

function run(args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(process.env.CMAKE || "cmake", args, { stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolveRun()
        : reject(new Error(`Windows runtime tools CMake failed: ${code}`)),
    );
  });
}

export async function isInstallerHelperReady(outputDir, arch) {
  try {
    const helperBytes = await readFile(join(outputDir, INSTALLER_HELPER_FILE));
    verifyRuntimeHostPe(helperBytes, arch);
    const manifest = JSON.parse(await readFile(join(outputDir, "build.json"), "utf8"));
    return (
      manifest.source === (await sourceDigest(INSTALLER_HELPER_SOURCES)) &&
      manifest.installerProcessHelper === createHash("sha256").update(helperBytes).digest("hex")
    );
  } catch {
    return false;
  }
}

export async function isRuntimeHostReady(outputDir, arch) {
  try {
    const hostBytes = await readFile(join(outputDir, RUNTIME_HOST_FILE));
    verifyRuntimeHostPe(hostBytes, arch);
    const signatureBytes = await readFile(join(outputDir, UPDATE_SIGNATURE_FILE));
    verifyRuntimeHostPe(signatureBytes, arch);
    const manifest = JSON.parse(await readFile(join(outputDir, "build.json"), "utf8"));
    return (
      manifest.runtimeHostSource === (await sourceDigest(RUNTIME_HOST_SOURCES)) &&
      manifest.binary === createHash("sha256").update(hostBytes).digest("hex") &&
      manifest.updateSignatureSource === (await sourceDigest(UPDATE_SIGNATURE_SOURCES)) &&
      manifest.updateSignature === createHash("sha256").update(signatureBytes).digest("hex")
    );
  } catch {
    return false;
  }
}

export async function buildWindowsRuntimeTools({ arch, outputDir }) {
  const plan = resolveRuntimeHostBuild(arch);
  const work = await mkdtemp(join(tmpdir(), "quin-runtime-tools-"));
  try {
    await run(["-S", source, "-B", work, ...plan.configureArgs, "-DCMAKE_BUILD_TYPE=Release"]);
    // 只构建 Job 宿主与验签器：安装器进程 helper 已改由 C# AnyCPU 版本负责
    // （packages/desktop/scripts/build-windows-installer-helper.mjs），
    // 两者产物同名同目录，再从这里构建会把它覆盖回「必须 MSVC」的 C++ 版本。
    await run([
      "--build",
      work,
      "--config",
      "Release",
      "--target",
      RUNTIME_HOST_TARGET,
      UPDATE_SIGNATURE_TARGET,
    ]);
    const releaseDir = join(work, ...(process.platform === "win32" ? ["Release"] : []));
    const hostBytes = await readFile(join(releaseDir, RUNTIME_HOST_FILE));
    verifyRuntimeHostPe(hostBytes, arch);
    const signatureBytes = await readFile(join(releaseDir, UPDATE_SIGNATURE_FILE));
    verifyRuntimeHostPe(signatureBytes, arch);
    await mkdir(outputDir, { recursive: true });
    await copyFile(join(releaseDir, RUNTIME_HOST_FILE), join(outputDir, RUNTIME_HOST_FILE));
    await copyFile(
      join(releaseDir, UPDATE_SIGNATURE_FILE),
      join(outputDir, UPDATE_SIGNATURE_FILE),
    );
    // build.json 只保留本链路的核验键；安装器 helper 的摘要由 C# 构建自行保证。
    const existingManifest = await readFile(join(outputDir, "build.json"), "utf8")
      .then((raw) => JSON.parse(raw))
      .catch(() => ({}));
    await writeFile(
      join(outputDir, "build.json"),
      JSON.stringify({
        ...existingManifest,
        runtimeHostSource: await sourceDigest(RUNTIME_HOST_SOURCES),
        binary: createHash("sha256").update(hostBytes).digest("hex"),
        updateSignatureSource: await sourceDigest(UPDATE_SIGNATURE_SOURCES),
        updateSignature: createHash("sha256").update(signatureBytes).digest("hex"),
      }),
    );
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const arch =
    args.find((arg) => arg.startsWith("--arch="))?.slice(7) ||
    process.env.QUIN_TARGET_ARCH ||
    process.arch;
  const outputDir =
    args.find((arg) => arg.startsWith("--output-dir="))?.slice(13) ||
    join(root, "packages/desktop/bundled-tools", `win32-${arch}`, "runtime-host");
  if (!args.includes("--if-windows") || process.platform === "win32") {
    // 就绪判定覆盖 Job 宿主与验签器；安装器进程 helper 归 C# 构建（build-windows-installer-helper.mjs），
    // 它的 AnyCPU PE 头（0x14c）本来就不该用 C++ 侧的架构校验来判。
    const ready = await isRuntimeHostReady(outputDir, arch);
    if (!args.includes("--ensure") || !ready) {
      await buildWindowsRuntimeTools({ arch, outputDir });
    }
  }
}
