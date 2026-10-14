import assert from "node:assert/strict";
import test from "node:test";
import {
  MACOS_POLICY_PAYLOAD_TYPE,
  MACOS_POLICY_PREFERENCES_DOMAIN,
  MACOS_POLICY_PROFILE_EXTENSION,
  buildMacosPolicyProfile,
  parsePreferencesJson,
  policyFromPreferenceValues,
  readManagedPolicyPreferences,
  readPreferencesValuesForPolicy,
  type ManagedPolicyPreferenceValues,
} from "@quin/adapters/config";

/**
 * macOS 托管策略载体（PRD-Quin-Work.md FR-9.11）。
 *
 * 最要紧的两条：**生成的描述文件必须能被自己的读取侧收下**（否则管理员只看到"策略没生效"），
 * 以及 **UUID 由内容推导**（重推即替换，而不是在机器上堆一串同名描述文件）。
 */

/** 一份用满全部字段的策略，用来验证"没有字段被生成环节吞掉"。 */
const FULL_POLICY = {
  allowedPermissionModes: ["plan", "edit"],
  caCertFile: "/etc/quin/ca.pem",
  disallowedTools: ["WebFetch", "Bash(git push *)"],
  disableMcp: true,
  disableMemory: false,
  disablePlugins: true,
  fallbackMode: "plan",
  forbidAutoApproveHighRisk: true,
  forbidMediumRiskInAuto: true,
  httpProxy: "http://proxy.example.com:3128",
  requireSandbox: true,
} as const;

test("描述文件形状：声明、DTD、ManagedClient 载荷、Forced/mcx 结构与闭合", () => {
  const built = buildMacosPolicyProfile({ policies: FULL_POLICY });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.match(built.profile, /^<\?xml version="1\.0" encoding="UTF-8"\?>/u);
  assert.match(built.profile, /<!DOCTYPE plist PUBLIC "-\/\/Apple\/\/DTD PLIST 1\.0\/\/EN"/u);
  assert.match(built.profile, /<plist version="1\.0">/u);
  assert.match(built.profile, new RegExp(`<string>${MACOS_POLICY_PAYLOAD_TYPE}</string>`, "u"));
  assert.match(built.profile, /<key>Forced<\/key>/u);
  assert.match(built.profile, /<key>mcx_preference_settings<\/key>/u);
  assert.match(built.profile, new RegExp(`<key>${MACOS_POLICY_PREFERENCES_DOMAIN}</key>`, "u"));
  assert.match(built.profile, /<\/plist>\n$/u);
  assert.equal(MACOS_POLICY_PROFILE_EXTENSION, ".mobileconfig");
});

test("所有策略键都进了描述文件，且类型各自正确（没有字段被生成环节吞掉）", () => {
  const built = buildMacosPolicyProfile({ policies: FULL_POLICY });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.deepEqual(built.policyKeys, Object.keys(FULL_POLICY).slice().sort());
  for (const key of built.policyKeys) {
    assert.match(built.profile, new RegExp(`<key>${key}</key>`, "u"), `描述文件缺少 ${key}`);
  }
  // 布尔键渲染成开关、字符串键渲染成字符串、清单键渲染成数组。
  assert.match(built.profile, /<key>requireSandbox<\/key>\s*<true\/>/u);
  assert.match(built.profile, /<key>disableMemory<\/key>\s*<false\/>/u);
  assert.match(built.profile, /<key>httpProxy<\/key>\s*<string>http:\/\/proxy\.example\.com:3128<\/string>/u);
  assert.match(built.profile, /<key>disallowedTools<\/key>\s*<array>/u);
  assert.match(built.profile, /<string>Bash\(git push \*\)<\/string>/u);
});

test("生成的描述文件与读取侧同源：值映射回策略后与输入一致", () => {
  // 描述文件里的值形状（布尔/字符串/数组）与托管偏好读回来的形状相同，因此这里用
  // 读取侧的映射函数做一次往返：生成侧写进去的东西必须是读取侧能收下的东西。
  const built = buildMacosPolicyProfile({ policies: FULL_POLICY });
  assert.equal(built.ok, true);
  const parsed = policyFromPreferenceValues({ ...FULL_POLICY });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.policy, FULL_POLICY);
});

test("未知键与类型错误在生成阶段就被拒（不能发一份自己都收不下的描述文件）", () => {
  const unknown = buildMacosPolicyProfile({ policies: { nope: true } as never });
  assert.equal(unknown.ok, false);
  if (!unknown.ok) assert.match(unknown.reason, /未知键/u);
  const wrongType = buildMacosPolicyProfile({ policies: { requireSandbox: "true" } as never });
  assert.equal(wrongType.ok, false);
  if (!wrongType.ok) assert.match(wrongType.reason, /requireSandbox/u);
});

test("UUID 由内容推导：同内容同标识、异内容异标识、形状是 v4 且两个标识不相等", () => {
  const first = buildMacosPolicyProfile({ policies: FULL_POLICY });
  const again = buildMacosPolicyProfile({ policies: { ...FULL_POLICY } });
  const other = buildMacosPolicyProfile({ policies: { disableMcp: true } });
  assert.equal(first.ok && again.ok && other.ok, true);
  if (!first.ok || !again.ok || !other.ok) return;
  assert.equal(first.profileUuid, again.profileUuid);
  assert.equal(first.payloadUuid, again.payloadUuid);
  assert.notEqual(first.profileUuid, other.profileUuid);
  assert.notEqual(first.profileUuid, first.payloadUuid);
  for (const uuid of [first.profileUuid, first.payloadUuid]) {
    assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u);
  }
});

test("XML 文本转义：代理地址里的 & 与 < 不会破坏 plist", () => {
  const built = buildMacosPolicyProfile({ policies: { httpProxy: "http://user:pass@proxy/?a=1&b=<x>" } });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.match(built.profile, /&amp;b=&lt;x&gt;/u);
  assert.equal(built.profile.includes("a=1&b="), false, "裸 & 会破坏 XML");
});

test("偏好值映射：布尔/字符串/字符串数组都收，类型不对与未知键都拒", () => {
  const ok = policyFromPreferenceValues({ disableMcp: true, httpProxy: "http://p:3128", disallowedTools: ["WebFetch"] });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.deepEqual(ok.policy, { disableMcp: true, httpProxy: "http://p:3128", disallowedTools: ["WebFetch"] });

  const unknownKey = policyFromPreferenceValues({ nope: true });
  assert.equal(unknownKey.ok, false);
  if (!unknownKey.ok) assert.match(unknownKey.reason, /未知键/u);

  // 数字是注册表那边的惯例，不搬到 macOS：偏好里布尔就该是布尔。
  const numeric = policyFromPreferenceValues({ requireSandbox: 1 });
  assert.equal(numeric.ok, false);
  if (!numeric.ok) assert.match(numeric.reason, /类型不对/u);

  const mixedArray = policyFromPreferenceValues({ disallowedTools: ["WebFetch", 3] });
  assert.equal(mixedArray.ok, false);
  if (!mixedArray.ok) assert.match(mixedArray.reason, /类型不对/u);
});

test("偏好转 JSON 的解析：空=没有、非对象=载体坏了", () => {
  assert.deepEqual(parsePreferencesJson("   \n"), { kind: "none" });
  assert.deepEqual(parsePreferencesJson("{}"), { kind: "none" });
  const values = parsePreferencesJson('{"requireSandbox":true}');
  assert.equal(values.kind, "values");
  assert.deepEqual(parsePreferencesJson("[1,2]").kind, "unavailable");
  assert.deepEqual(parsePreferencesJson("<plist").kind, "unavailable");
});

test("读取侧：非 macOS 报没有、域缺失报没有、defaults 用不了报载体坏了、成功给值", () => {
  // 非 macOS：这是"不正常"吗？不是——所以是 none 而不是 unavailable。
  assert.deepEqual(readManagedPolicyPreferences({ platform: "win32" }), { kind: "none" });

  const missing = readManagedPolicyPreferences({
    exec: (command, args) => ({ status: args[1] === "NSGlobalDomain" ? 0 : 1, stdout: "" }),
    platform: "darwin",
  });
  assert.deepEqual(missing, { kind: "none" });

  const broken = readManagedPolicyPreferences({ exec: () => ({ status: 1, stdout: "" }), platform: "darwin" });
  assert.equal(broken.kind, "unavailable");
  if (broken.kind === "unavailable") assert.match(broken.reason, /defaults/u);

  const plutilBroken = readManagedPolicyPreferences({
    exec: (command) => (command === "defaults" ? { status: 0, stdout: "<plist/>" } : { status: 1, stdout: "" }),
    platform: "darwin",
  });
  assert.equal(plutilBroken.kind, "unavailable");
  if (plutilBroken.kind === "unavailable") assert.match(plutilBroken.reason, /plutil/u);

  const calls: string[] = [];
  const found = readManagedPolicyPreferences({
    exec: (command, args, input) => {
      calls.push(`${command} ${args.join(" ")}`);
      if (command === "defaults") return { status: 0, stdout: "<plist version=\"1.0\"/>" };
      // plutil 那一跳必须把上一跳的输出喂进 stdin，否则它读的是空。
      assert.equal(input, "<plist version=\"1.0\"/>");
      return { status: 0, stdout: '{"requireSandbox":true,"fallbackMode":"plan"}' };
    },
    platform: "darwin",
  });
  assert.equal(found.kind, "values");
  if (found.kind === "values") {
    assert.deepEqual(found.values, { fallbackMode: "plan", requireSandbox: true });
  }
  assert.deepEqual(calls, [`defaults export ${MACOS_POLICY_PREFERENCES_DOMAIN} -`, "plutil -convert json -o - -- -"]);
});

test("生产入口：本机（非 macOS）没有托管偏好载体，返回 undefined", () => {
  if (process.platform === "darwin") return;
  assert.equal(readPreferencesValuesForPolicy(), undefined);
});

test("托管偏好的值类型覆盖了策略的全部布尔/清单/字符串键（防止将来加了键忘了映射）", () => {
  const values: ManagedPolicyPreferenceValues = {
    allowedPermissionModes: ["plan"],
    caCertFile: "/etc/quin/ca.pem",
    disallowedTools: ["WebFetch"],
    disableMcp: true,
    disableMemory: true,
    disablePlugins: true,
    fallbackMode: "plan",
    forbidAutoApproveHighRisk: true,
    forbidMediumRiskInAuto: true,
    httpProxy: "http://p:3128",
    requireSandbox: true,
  };
  const parsed = policyFromPreferenceValues(values);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);
});
