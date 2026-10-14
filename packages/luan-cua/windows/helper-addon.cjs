/**
 * Windows Computer Use Helper 的"原生 addon"位（PRD FR-7）。
 *
 * **本实现不需要原生 addon**：能力层走 PowerShell + .NET（`System.Drawing` 截屏、
 * Win32 P/Invoke 做窗口与鼠标输入），因此没有 `.node` 二进制。产线契约
 * （`luanCuaRuntime.windows.nativeAddon`）要求该字段指向一个真实存在的文件，
 * 所以这里保留一个**诚实的说明文件**，而不是塞一个空 `.node` 让后面的人去猜。
 *
 * 如果将来改成原生实现，把这个文件换成真正的 addon，并同步
 * `scripts/build-cua-helper.mjs` 与产线清单里的 sha256。
 */

module.exports = {
  /** 供排障读取：这一版为什么没有原生 addon。 */
  reason: "windows-cua-uses-powershell",
};
