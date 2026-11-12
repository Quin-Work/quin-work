// 原因：tsup/esbuild 默认把 node: 前缀剥离（node:sqlite → sqlite），而 sqlite 不是真实依赖，
// 产物启动即 ERR_MODULE_NOT_FOUND，导致手机配对服务起不来、移动端二维码空白。
// 构建后统一补回 node: 前缀。
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
// 只有「必须带 node: 前缀才存在」的内置模块才需要补；fs/path 等裸名 Node 同样能解析。
const NODE_ONLY_BUILTINS = ["sqlite"];

let patched = 0;
for (const name of readdirSync(dist)) {
  if (!name.endsWith(".js")) continue;
  const file = join(dist, name);
  const before = readFileSync(file, "utf8");
  let source = before;
  for (const moduleName of NODE_ONLY_BUILTINS) {
    source = source.replaceAll(`from "${moduleName}"`, `from "node:${moduleName}"`);
    source = source.replaceAll(`require("${moduleName}")`, `require("node:${moduleName}")`);
  }
  if (source !== before) {
    writeFileSync(file, source);
    patched += 1;
  }
}
console.log(`[fix-node-protocol] patched ${patched} file(s)`);
