/**
 * windows-git-bash-discovery 标准调用示例：注入可执行性探测与注册表读取，
 * 让调用方（以及测试）完全不碰真实磁盘。
 */
import { discoverWindowsGitBash } from "./discovery.js";

export async function exampleDiscoverGitBash(input: {
  env: NodeJS.ProcessEnv;
  installedPaths: ReadonlySet<string>;
}) {
  return discoverWindowsGitBash({
    env: input.env,
    platform: "win32",
    isExecutable: (path) => input.installedPaths.has(path),
    // 安装记录不是可用性的唯一依据：读失败由调用方决定是忽略还是记录。
    readRegistryInstallRoots: async () => [],
  });
}
