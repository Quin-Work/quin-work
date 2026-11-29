# credential-security

凭据加解密契约与"私有进程通道桥"。公开面是 `module.ts`（实现 + 协议 schema）与 `contract.ts`（契约与错误码）；
系统密钥的存放位置、格式版本、迁移策略都不属于本模块，由各自的 provider 与调用方既有的凭据容器负责。

- `CredentialCipher`（`contract.ts`）：`encrypt(value)` / `decrypt(value)` 允许同步或异步返回，
  `needsMigration?(value)` 只回答"这个值是不是旧格式、下次整组写入时该重新加密"。
- `createCredentialCipherBridge(send, { timeoutMs? })`（`bridge.ts`）：需求方一侧。每次加解密是一条带
  `requestId` 的请求，回复按 `requestId` 结束**恰好一次**等待；`dispose()` 拒绝全部等待项。
- `executeCredentialCipherRequest(cipher, request)`（`bridge.ts`）：owner 一侧。只回受控错误分类。
- `credential*Schema`（`../validation.ts`）：载荷上限与形状。两侧必须用同一份，否则一端合法、另一端非法，
  等待项就永远不结束。

不变量：

- 系统主密钥**不进入任何消息载荷**，也不因"通道可用"就下放到子进程；请求也不接受目录参数，
  凭据目录由 owner 绑定。
- 一次请求对应恰好一次终态：成功、受控失败、超时、`dispose`。非法回复不得留下等待项 ——
  Host 在凭据文件锁内等待，遗留等待项会把整个凭据文件一起堵死。
- 解密失败（密文损坏/密钥不匹配）与安全存储不可用是**两个**错误分类，不能混用：
  前者才意味着"登录失效"，后者只意味着"解锁后重试"。
- 只走已建立的可信进程通道；日志不记录凭据输入与输出。

Quin 与上游的差异（有意）：

- 上游用系统钥匙串（`@napi-rs/keyring`）托管随机密钥并写入 `enc:v2:os:` 密文；Quin 不引入原生钥匙串依赖，
  Desktop 侧的主密钥来自 Electron `safeStorage`（Windows DPAPI / macOS Keychain / Linux libsecret），
  由 Main 解密后自持，密文格式继续是 `enc:v1:`。
- 因此上游"数据根切换后把系统条目登记到新路径"（`credential-key-share-*`）在 Quin 没有对应物：
  safeStorage 密钥属于「本机本用户」而不是「某个凭据文件路径」，复制 `credentials.json` 后同一把密钥仍然可解。
- 独立 Server / CLI 没有可委托的 owner，仍由本进程自持密钥（环境变量 `QUIN_CREDENTIAL_SECRET`
  或可推导回退）；桥缺失时**回落而不是拒绝服务** —— 旧凭据必须一直读得出来。
