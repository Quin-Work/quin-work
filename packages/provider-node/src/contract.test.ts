import { describe, expect, it } from "vitest";
import {
  QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
  QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV,
  UnsupportedProviderConfigVersionError,
  decodeProviderConfigFile,
  encodeProviderConfigFile,
} from "./contract.js";
import {
  exampleNormalizeProviderConfigFile,
  exampleProviderPathEnv,
  exampleResolveProviderPaths,
} from "./contract.example.js";

const envelope = {
  schemaVersion: 1,
  config: {
    providerOrder: ["personal"],
    defaultModelSelection: { providerId: "personal", modelId: "model-a" },
    providerConfigRules: { providerRules: [] },
    modelConfigRules: { providerModelRules: [], manualProviderModelRules: [] },
  },
};

/**
 * provider-node 契约：路径解析与版本化文件格式。
 * 断言只覆盖"宿主如何接线"，不碰下载/缓存等实现细节。
 */

describe("provider-node contract", () => {
  it("requires both runtime paths and trims the environment values", () => {
    const env = {
      [QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: "  /data/builtin.json ",
      [QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: "/data/personal.json",
    };
    const paths = exampleResolveProviderPaths(env);
    expect(paths).toEqual({
      quinBuiltinFilePath: "/data/builtin.json",
      personalFilePath: "/data/personal.json",
    });
    // 回传给子进程的环境变量必须能再次解析出同一组路径。
    expect(exampleResolveProviderPaths(exampleProviderPathEnv(paths!))).toEqual(paths);
  });

  it("returns null when unset and fails when only one side is provided", () => {
    expect(exampleResolveProviderPaths({})).toBeNull();
    expect(() =>
      exampleResolveProviderPaths({ [QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: "/data/p.json" }),
    ).toThrow("必须同时提供");
  });

  it("round-trips the versioned file envelope without leaking internal models", () => {
    const decoded = decodeProviderConfigFile(envelope);
    expect(decoded.providerOrder).toEqual(["personal"]);
    expect(decoded.defaultModelSelection).toEqual(envelope.config.defaultModelSelection);
    expect(encodeProviderConfigFile(decoded)).toEqual(envelope);
    expect(exampleNormalizeProviderConfigFile(envelope)).toEqual(envelope);
  });

  it("rejects missing, future and structurally invalid envelopes", () => {
    expect(() => decodeProviderConfigFile({ config: envelope.config })).toThrow(
      UnsupportedProviderConfigVersionError,
    );
    try {
      decodeProviderConfigFile({ ...envelope, schemaVersion: 2 });
      expect.unreachable("future schemaVersion must be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(UnsupportedProviderConfigVersionError);
      expect((error as UnsupportedProviderConfigVersionError).version).toBe(2);
    }
    expect(() => decodeProviderConfigFile({ ...envelope, extra: true })).toThrow();
  });

  it("does not mutate the caller's file content", () => {
    const original = structuredClone(envelope);
    exampleNormalizeProviderConfigFile(envelope);
    expect(envelope).toEqual(original);
  });
});
