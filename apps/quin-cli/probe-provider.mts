import { readFile } from "node:fs/promises";
import { ProviderConfigMap, ProviderConfig, ProviderApiConfig } from "@quin/provider";

const raw = JSON.parse(await readFile("../../config/provider/quin-builtin.json", "utf8"));
const rules = raw.config.providerConfigRules;
console.log("providerConfigRules 条目数:", rules.length);
console.log("首条结构:", JSON.stringify(rules[0]).slice(0, 220));

const map = new ProviderConfigMap(rules.map((r: any) => ({ providerId: r.providerId, templateId: r.templateId, providerName: r.providerName, enabled: r.enabled, config: new ProviderConfig(r.config) })));
const ids = (map as any).rules?.().map((r: any) => r.providerId) ?? [];
console.log("provider 数量:", ids.length);
console.log("前 8 个 id:", ids.slice(0, 8).join(", "));

// 覆盖：给首个 provider 换 baseUrl，观察 api 是递归合并还是整体替换
const firstId = ids[0];
const first = (map as any).rules().find((r: any) => r.providerId === firstId);
console.log("\n首个 provider 的 api:", JSON.stringify(first.config.api?.toJSON?.() ?? first.config.api).slice(0, 200));
const overlay = new ProviderConfigMap([{ providerId: firstId, config: new ProviderConfig({ api: new ProviderApiConfig({ baseUrl: "http://127.0.0.1:11434/v1" }) }) }] as any);
const merged = map.overlay(overlay as any);
const m = (merged as any).rules().find((r: any) => r.providerId === firstId);
console.log("覆盖后 api:", JSON.stringify(m.config.api?.toJSON?.() ?? m.config.api).slice(0, 260));
console.log("覆盖后 templateId 是否保留:", m.templateId);
