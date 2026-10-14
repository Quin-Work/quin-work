import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyVoiceEndpointHost,
  resolveVoiceTranscriptionDestination,
  voiceEndpointView,
} from "../src/voice/voicePrivacy.js";

/**
 * 语音隐私指示（PRD-Quin-Work.md FR-14.11 / FR-14.30）的纯逻辑。
 *
 * 这里的判断直接决定界面敢不敢说「不出本机 / 不经过公网」：
 * 把公网上传误判成内网是事故，反过来把内网说成公网只是保守，所以边界判定
 * 必须逐条钉住；去向解析要能区分「钉死服务商」「唯一候选」「多候选路由」。
 */

test("主机名分类：回环地址判为本机", () => {
  assert.equal(classifyVoiceEndpointHost("localhost"), "machine");
  assert.equal(classifyVoiceEndpointHost("LocalHost"), "machine");
  assert.equal(classifyVoiceEndpointHost("api.localhost"), "machine");
  assert.equal(classifyVoiceEndpointHost("127.0.0.1"), "machine");
  assert.equal(classifyVoiceEndpointHost("127.8.8.8"), "machine");
  assert.equal(classifyVoiceEndpointHost("::1"), "machine");
});

test("主机名分类：私有网段与单标签主机判为内网", () => {
  assert.equal(classifyVoiceEndpointHost("10.0.0.1"), "lan");
  assert.equal(classifyVoiceEndpointHost("192.168.1.10"), "lan");
  assert.equal(classifyVoiceEndpointHost("172.16.0.1"), "lan");
  assert.equal(classifyVoiceEndpointHost("172.31.255.1"), "lan");
  assert.equal(classifyVoiceEndpointHost("169.254.10.10"), "lan");
  assert.equal(classifyVoiceEndpointHost("whisper.local"), "lan");
  // 单标签主机名不可能是公网 FQDN：hosts 条目或内网解析
  assert.equal(classifyVoiceEndpointHost("mywhisper"), "lan");
});

test("主机名分类：其余一律按公网（含 172.32+ 与认不出的地址）", () => {
  assert.equal(classifyVoiceEndpointHost("api.deepseek.com"), "public");
  assert.equal(classifyVoiceEndpointHost("8.8.8.8"), "public");
  assert.equal(classifyVoiceEndpointHost("172.32.0.1"), "public");
  assert.equal(classifyVoiceEndpointHost("example.localhost.com"), "public");
  assert.equal(classifyVoiceEndpointHost(""), "public");
});

test("baseUrl 解析：取展示用 host（含端口），解析不了返回 null", () => {
  assert.deepEqual(voiceEndpointView("https://api.deepseek.com/v1"), {
    host: "api.deepseek.com",
    scope: "public",
  });
  assert.deepEqual(voiceEndpointView("http://127.0.0.1:8080/api"), {
    host: "127.0.0.1:8080",
    scope: "machine",
  });
  assert.deepEqual(voiceEndpointView("http://192.168.1.5:9000"), {
    host: "192.168.1.5:9000",
    scope: "lan",
  });
  assert.equal(voiceEndpointView(null), null);
  assert.equal(voiceEndpointView(undefined), null);
  assert.equal(voiceEndpointView(""), null);
  assert.equal(voiceEndpointView("not-a-url"), null);
  assert.equal(voiceEndpointView("file:///tmp/audio"), null);
});

test("去向解析：没有候选时返回 null（界面不显示去向）", () => {
  assert.equal(resolveVoiceTranscriptionDestination(undefined, []), null);
});

test("去向解析：钉死的服务商优先，端点可解析就明说", () => {
  const candidates = [
    { providerId: "cloud", label: "Cloud", baseUrl: "https://api.example.com" },
    { providerId: "local", label: "Whisper", baseUrl: "http://127.0.0.1:8080" },
  ];
  assert.deepEqual(resolveVoiceTranscriptionDestination({ sttProviderId: "local" }, candidates), {
    kind: "endpoint",
    host: "127.0.0.1:8080",
    scope: "machine",
  });
});

test("去向解析：钉死的服务商没有可解析端点时只报名字，不编一个", () => {
  const candidates = [
    { providerId: "local", label: "Whisper", baseUrl: null },
    { providerId: "cloud", label: "Cloud", baseUrl: "https://api.example.com" },
  ];
  assert.deepEqual(resolveVoiceTranscriptionDestination({ sttProviderId: "local" }, candidates), {
    kind: "providers",
    labels: ["Whisper"],
  });
});

test("去向解析：钉死的 id 不在候选里时按自动路由处理", () => {
  const candidates = [
    { providerId: "a", label: "A", baseUrl: "https://a.example.com" },
    { providerId: "b", label: "B", baseUrl: "https://b.example.com" },
  ];
  assert.deepEqual(resolveVoiceTranscriptionDestination({ sttProviderId: "gone" }, candidates), {
    kind: "providers",
    labels: ["A", "B"],
  });
});

test("去向解析：自动路由且唯一候选 → 明说端点；多候选 → 只列候选名", () => {
  const single = [{ providerId: "only", label: "Only", baseUrl: "https://api.example.com" }];
  assert.deepEqual(resolveVoiceTranscriptionDestination(undefined, single), {
    kind: "endpoint",
    host: "api.example.com",
    scope: "public",
  });
  const multiple = [
    ...single,
    { providerId: "second", label: "Second", baseUrl: "http://10.0.0.3:9000" },
  ];
  // 候选多于一个时 UI 不复刻 CLI 的路由顺序，猜错就是骗人——只列名字。
  assert.deepEqual(resolveVoiceTranscriptionDestination(undefined, multiple), {
    kind: "providers",
    labels: ["Only", "Second"],
  });
});
