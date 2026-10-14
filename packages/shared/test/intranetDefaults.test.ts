import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_INTRANET_MACHINE_HOST,
  INTRANET_ASSET_BASE_URL,
  INTRANET_ASSET_SERVICE_PORT,
  INTRANET_DEPS_BASE_URL,
  INTRANET_MACHINE_HOST,
  INTRANET_PROBE_SERVICE_PATH,
  INTRANET_PROBE_SERVICE_PORT,
  INTRANET_PROBE_SERVICE_URL,
  resolveIntranetDepsBaseUrl,
  resolveIntranetMachineHost,
} from "../src/intranetDefaults.js";

/**
 * 内网自建镜像的地址来源与派生 URL。
 *
 * 这个模块有两条**语义不同**的路径，断言必须分开看：
 * - 导出常量（INTRANET_ASSET_BASE_URL 等）是**模块加载时**的快照，只在加载那一刻读 env；
 * - 两个函数是**调用时**取值，默认参数每次调用都重新读 process.env。
 *
 * 断言分四层：纯函数归一化、加载时派生的 URL 字面量、跨进程端口／路径常量、
 * 快照与实时取值的行为差异。env 相关用例一律用带 query 的动态 import 取独立模块实例，
 * 并显式 delete／设置 env 键（不依赖运行环境是否干净），结束后还原 process.env。
 */

type IntranetDefaultsModule = typeof import("../src/intranetDefaults.js");

/**
 * 以指定的 process.env 覆盖加载一份**独立**的模块实例。
 * query 只用于让 ESM 缓存把每次调用当成不同模块；用例之间必须传不同 query。
 * env 值为 undefined 表示删除该键，从而覆盖掉运行环境里可能已有的设置。
 */
async function loadIntranetDefaults(
  query: string,
  env: Record<string, string | undefined> = {},
): Promise<IntranetDefaultsModule> {
  const saved = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(env)) {
    saved.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    const specifier = `../src/intranetDefaults.js?case=${query}`;
    return (await import(specifier)) as IntranetDefaultsModule;
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("主机地址只做 trim：合法地址原样返回，首尾空白被裁掉", () => {
  assert.equal(resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "10.0.0.9" }), "10.0.0.9");
  assert.equal(resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "  10.0.0.9\n" }), "10.0.0.9");
  assert.equal(
    resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "\t intranet.example " }),
    "intranet.example",
  );
  // 只裁空白，不改内容：端口、路径、协议头都不在这里处理。
  assert.equal(
    resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "10.0.0.9:8080" }),
    "10.0.0.9:8080",
  );
});

test("边界：空串、纯空白与未设置都落到默认空值，不把空白透传成主机名", () => {
  // 基准合法样本：同一函数确实返回非空主机名，下面的回退不是「函数整体失效」。
  assert.equal(
    resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "intranet.example" }),
    "intranet.example",
  );

  assert.equal(DEFAULT_INTRANET_MACHINE_HOST, "");
  for (const value of ["", " ", "   \t\n ", undefined]) {
    assert.equal(
      resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: value }),
      DEFAULT_INTRANET_MACHINE_HOST,
      String(value),
    );
  }
  // 键缺失与键为空走同一个分支。
  assert.equal(resolveIntranetMachineHost({}), DEFAULT_INTRANET_MACHINE_HOST);
});

test("有主机时派生的三个 URL 是固定字面量（端口与路径都是契约的一部分）", async () => {
  const mod = await loadIntranetDefaults("derived-with-host", {
    INTRANET_MACHINE_HOST: "  10.1.2.3 ",
    LUAN_DEPS_BASE_URL: undefined,
  });
  // 常量路径同样先 trim 再拼接，不会把 env 里的空白带进 URL。
  assert.equal(mod.INTRANET_MACHINE_HOST, "10.1.2.3");
  assert.equal(mod.INTRANET_ASSET_BASE_URL, "http://10.1.2.3:12345/luan");
  assert.equal(mod.INTRANET_DEPS_BASE_URL, "http://10.1.2.3:12345/luan/deps");
  assert.equal(mod.INTRANET_PROBE_SERVICE_URL, "http://10.1.2.3:3850/api/intranet/probe");
  // 依赖地址是资产地址的下级路径：同一台机器的同一个服务端点。
  assert.equal(mod.INTRANET_DEPS_BASE_URL, `${mod.INTRANET_ASSET_BASE_URL}/deps`);
});

test("负例：主机为空时不拼半截 URL，三个派生地址一律是空串而不是带空主机的地址", async () => {
  // 基准合法样本：同一条派生逻辑在有主机时确实产出完整 URL，空串不是「派生逻辑没跑」。
  const withHost = await loadIntranetDefaults("empty-host-control", {
    INTRANET_MACHINE_HOST: "10.1.2.3",
  });
  assert.equal(withHost.INTRANET_ASSET_BASE_URL, "http://10.1.2.3:12345/luan");

  for (const [index, value] of [undefined, "", "   "].entries()) {
    const mod = await loadIntranetDefaults(`empty-host-${index}`, {
      INTRANET_MACHINE_HOST: value,
    });
    assert.equal(mod.INTRANET_MACHINE_HOST, "");
    assert.equal(mod.INTRANET_ASSET_BASE_URL, "", String(value));
    assert.equal(mod.INTRANET_DEPS_BASE_URL, "", String(value));
    assert.equal(mod.INTRANET_PROBE_SERVICE_URL, "", String(value));
  }
});

test("跨进程契约：资产服务端口 12345、探针端口 3850 与探针路径不能被改动", () => {
  assert.equal(INTRANET_ASSET_SERVICE_PORT, 12345);
  assert.equal(INTRANET_PROBE_SERVICE_PORT, 3850);
  assert.equal(INTRANET_PROBE_SERVICE_PATH, "/api/intranet/probe");
  // 静态导入实例与其函数在同一 env 下必然一致（常量只是加载时求值一次的结果）。
  assert.equal(INTRANET_MACHINE_HOST, resolveIntranetMachineHost());
  assert.equal(
    INTRANET_ASSET_BASE_URL,
    INTRANET_MACHINE_HOST ? `http://${INTRANET_MACHINE_HOST}:12345/luan` : "",
  );
  assert.equal(
    INTRANET_PROBE_SERVICE_URL,
    INTRANET_MACHINE_HOST ? `http://${INTRANET_MACHINE_HOST}:3850/api/intranet/probe` : "",
  );
  assert.equal(
    INTRANET_DEPS_BASE_URL,
    INTRANET_ASSET_BASE_URL ? `${INTRANET_ASSET_BASE_URL}/deps` : "",
  );
});

test("依赖地址解析：显式 LUAN_DEPS_BASE_URL 优先于主机，且去掉首尾空白与全部末尾斜杠", () => {
  // 基准合法样本：同一输入下主机回退分支可用，说明优先级判定不是「显式值被忽略」。
  assert.equal(
    resolveIntranetDepsBaseUrl({ INTRANET_MACHINE_HOST: "10.0.0.9" }),
    "http://10.0.0.9:12345/luan/deps",
  );
  assert.equal(
    resolveIntranetDepsBaseUrl({
      LUAN_DEPS_BASE_URL: "https://mirror.example/d",
      INTRANET_MACHINE_HOST: "10.0.0.9",
    }),
    "https://mirror.example/d",
  );
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "  https://mirror.example/d/  " }),
    "https://mirror.example/d",
  );
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "https://mirror.example/d////" }),
    "https://mirror.example/d",
  );
  // 末尾斜杠全被去掉：根地址只剩主机名，不会留下尾斜杠。
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "https://mirror.example/" }),
    "https://mirror.example",
  );
});

test("边界：纯空白视为未配置而回落主机，只有斜杠的输入则退化成空串（既不报错也不回落）", () => {
  // 基准合法样本：同一分支上显式值确实能生效。
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "https://mirror.example/d" }),
    "https://mirror.example/d",
  );

  // 纯空白 trim 后为空 → 走主机回落分支。
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "   ", INTRANET_MACHINE_HOST: "10.0.0.9" }),
    "http://10.0.0.9:12345/luan/deps",
  );

  // 只有斜杠：非空所以通过了显式值判定，去尾斜杠后却成了空串——返回值是可用的空地址。
  assert.equal(resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "///" }), "");
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "///", INTRANET_MACHINE_HOST: "10.0.0.9" }),
    "",
  );
});

test("负例：两个变量都没有配置时抛错，错误信息点名两个变量以便运维定位", () => {
  // 基准合法样本：同结构的输入在配置任一变量时都能返回地址，抛错不是「函数永远抛」。
  assert.equal(
    resolveIntranetDepsBaseUrl({ INTRANET_MACHINE_HOST: "10.0.0.9" }).endsWith("/luan/deps"),
    true,
  );
  assert.equal(
    resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "https://mirror.example/d" }),
    "https://mirror.example/d",
  );

  assert.throws(
    () => resolveIntranetDepsBaseUrl({}),
    /Configure LUAN_DEPS_BASE_URL or INTRANET_MACHINE_HOST in \.env before downloading internal dependencies/,
  );
  assert.throws(() => resolveIntranetDepsBaseUrl({ LUAN_DEPS_BASE_URL: "   " }));
});

test("加载时的常量是快照，默认参数是每次调用重新读 env", async () => {
  const mod = await loadIntranetDefaults("snapshot-vs-live", {
    INTRANET_MACHINE_HOST: "10.9.9.9",
    LUAN_DEPS_BASE_URL: undefined,
  });
  assert.equal(mod.INTRANET_MACHINE_HOST, "10.9.9.9");
  assert.equal(mod.INTRANET_ASSET_BASE_URL, "http://10.9.9.9:12345/luan");

  try {
    process.env.INTRANET_MACHINE_HOST = "10.7.7.7";
    process.env.LUAN_DEPS_BASE_URL = "https://mirror.example/d/";
    // 导出常量不会被后续 env 改动改写。
    assert.equal(mod.INTRANET_MACHINE_HOST, "10.9.9.9");
    assert.equal(mod.INTRANET_ASSET_BASE_URL, "http://10.9.9.9:12345/luan");
    assert.equal(mod.INTRANET_PROBE_SERVICE_URL, "http://10.9.9.9:3850/api/intranet/probe");
    // 函数默认参数读的是当时的 env。
    assert.equal(mod.resolveIntranetMachineHost(), "10.7.7.7");
    assert.equal(mod.resolveIntranetDepsBaseUrl(), "https://mirror.example/d");

    // 显式传参时完全不看 process.env。
    assert.equal(mod.resolveIntranetMachineHost({ INTRANET_MACHINE_HOST: "10.0.0.9" }), "10.0.0.9");
    assert.equal(
      mod.resolveIntranetDepsBaseUrl({ INTRANET_MACHINE_HOST: "10.0.0.9" }),
      "http://10.0.0.9:12345/luan/deps",
    );
  } finally {
    delete process.env.INTRANET_MACHINE_HOST;
    delete process.env.LUAN_DEPS_BASE_URL;
  }
});

test("契约：主机地址不做格式校验，带协议头的值会被原样拼进 URL", async () => {
  // 文档化当前行为：值只被 trim，不会被解析或剥离协议头。
  const mod = await loadIntranetDefaults("no-scheme-validation", {
    INTRANET_MACHINE_HOST: "http://10.0.0.9",
  });
  assert.equal(mod.INTRANET_MACHINE_HOST, "http://10.0.0.9");
  assert.equal(mod.INTRANET_ASSET_BASE_URL, "http://http://10.0.0.9:12345/luan");

  // 对照：同一位置换成裸主机名时 URL 形态正常，说明畸形拼接来自输入而非拼接逻辑。
  const clean = await loadIntranetDefaults("no-scheme-validation-control", {
    INTRANET_MACHINE_HOST: "10.0.0.9",
  });
  assert.equal(clean.INTRANET_ASSET_BASE_URL, "http://10.0.0.9:12345/luan");
});
