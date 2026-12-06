# windows-git-bash-discovery

Windows 上「找到可用的 Git Bash」的唯一实现。上游 v4.0.0 的 `shared/node/windowsGitBashDiscovery` 逐字迁入。

意图：Quin 的主平台是 Windows，Bash 工具必须先定位到 Git Bash 才能工作。旧的实现只有「两条固定路径 + PATH 上的 git.exe 推兄弟目录」三条线索，Scoop / Chocolatey / 注册表 / `ProgramFiles` 环境变量这几类常见安装全部找不到。

## 不变量

- **顺序固定**：固定路径（`C:\Program Files\Git\bin\bash.exe`、x86）→ PATH 上 `git`/`git.exe` 的兄弟目录 → PATH 上的 `git-bash.exe` → `ProgramFiles` / `ProgramFiles(x86)` / `ProgramW6432` / `GIT_INSTALL_ROOT` → 注册表 `Software\GitForWindows\InstallPath`（HKCU/HKLM × 64/32 位视图）→ Scoop（环境变量、`config.json`、shims 目录、`~/scoop`）→ Chocolatey（三个明确变量）。
- **布局校验不猜安装**：一条根目录要被接受，必须同时存在 `bin\bash.exe`、`cmd\git.exe` 与 `git-bash.exe`。只有第一个 git 是代理/精简安装时，必须继续后面的线索，不能在第一个命中处停下。
- **只读、有界**：注册表通过系统 PowerShell 只读固定键并输出 UTF-8（避免 `reg.exe` 本地代码页损坏中文路径），3 秒超时；Scoop `config.json` 与所有安装记录文件都限制 64 KiB，超限视为不可用。
- **共享安装不猜**：全局 Scoop / Chocolatey 必须有显式环境变量线索；不扫 ProgramData 或其它用户的目录。
- **非 win32 直接返回 `undefined`**：探测不做平台猜测。
- 可执行性检查可注入（`isExecutable` / `readRegistryInstallRoots` / `readTextFile`），测试不碰真实磁盘与注册表。

## 与调用方的关系

`adapters/src/exec/bash-shell-provider.ts` 的 `resolveWindowsGitBashShell` 是唯一调用点：拿到路径后包装成 `git-bash` dialect 的 provider；返回 `undefined` 时由它决定是否回落到 CMD。本模块只回答「哪里有 Git Bash」，不决定用不用。
