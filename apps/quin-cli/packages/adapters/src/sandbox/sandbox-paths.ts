/**
 * 沙箱路径判定（PRD-Quin-Work.md FR-6.2 / FR-6.8）。
 *
 * 只做一件事：判断某个路径是否落在给定根目录之内。执行适配器用它决定"这条命令的 cwd 能不能用沙箱跑"——
 * 判错的两种后果都很糟：把工作区外的目录当成沙箱内（**看起来在沙箱里、其实在真实文件系统上**），
 * 或者把沙箱内的目录判成外面（沙箱形同禁用）。
 *
 * 口径：
 * - 按**规范化后的字符串前缀**判断，且要求分隔符边界（`/root` 不该匹配 `/root2`）；
 * - 同时接受 `\` 与 `/`（Windows 上两种都会出现）；
 * - 大小写**不敏感**（Windows 路径语义）。
 */

export function isPathInside(parent: string, candidate: string): boolean {
  const normalize = (value: string): string =>
    value.replace(/[\\/]+$/u, "").replace(/\\/gu, "/").toLowerCase();
  const normalizedParent = normalize(parent);
  const normalizedCandidate = normalize(candidate);
  if (normalizedParent === "") return normalizedCandidate.startsWith("/");
  return (
    normalizedCandidate === normalizedParent ||
    normalizedCandidate.startsWith(`${normalizedParent}/`)
  );
}
