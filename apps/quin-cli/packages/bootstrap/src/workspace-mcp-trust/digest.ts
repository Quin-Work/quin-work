import { createHash } from "node:crypto";
import { isAbsolute, resolve } from "node:path";

import type { McpServerConfig } from "@quin/contracts";
import { sanitizeHookDisplayText } from "@quin/core";
import { normalizeMcpStdioCommand } from "@quin/shared";

/**
 * 执行面配置：摘要只覆盖"实际会被执行的东西"。
 *
 * `enabled` 与 `source` 是宿主附加的运行时开关/来源，改它们不该让用户重新授权；
 * stdio 的 command/args 先做 Windows `cmd /c` 归一，避免同一份配置在不同外壳下算出不同摘要。
 */
export function executionConfig(config: McpServerConfig, workingDirectory: string): unknown {
  const { enabled: _enabled, source: _source, ...execution } = config;
  return config.type === "stdio"
    ? {
        ...execution,
        ...normalizeMcpStdioCommand(config.command, config.args),
        env: config.env ?? {},
        cwd: config.cwd
          ? isAbsolute(config.cwd)
            ? config.cwd
            : resolve(workingDirectory, config.cwd)
          : workingDirectory,
      }
    : { ...execution, headers: config.headers ?? {} };
}

/** 稳定摘要：对象键排序后再序列化，字段书写顺序不影响结果。 */
export function hash(value: unknown): string {
  return createHash("sha256")
    .update(
      JSON.stringify(value, (_key, item) => {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          return Object.fromEntries(
            Object.keys(item)
              .sort()
              .map((key) => [key, (item as Record<string, unknown>)[key]]),
          );
        }
        return item;
      }),
    )
    .digest("hex");
}

/**
 * 展示用声明：只给命令/地址与 env/header 的**键名**，取值一律脱敏。
 *
 * UI 拿到的是这份字符串，它不能成为凭证泄漏面。
 */
export function displayConfig(config: McpServerConfig, workingDirectory: string): string {
  if (config.type === "stdio")
    return sanitizeHookDisplayText(
      JSON.stringify(
        {
          command: sanitizeHookDisplayText([config.command, ...(config.args ?? [])].join(" ")),
          cwd: config.cwd ?? workingDirectory,
          env: Object.keys(config.env ?? {}),
        },
        null,
        2,
      ),
    );
  const url = new URL(config.url);
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return JSON.stringify(
    {
      type: config.type,
      url: url.toString(),
      headers: Object.keys(config.headers ?? {}),
      oauth: config.oauth?.type,
    },
    null,
    2,
  );
}
