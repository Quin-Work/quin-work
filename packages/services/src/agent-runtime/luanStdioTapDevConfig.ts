import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LuanStdioTapDevState } from "@luan/shared";
import { getAppConfigDir } from "#src/paths.js";
import { isEffectiveDevelopmentNodeEnv } from "#src/runtime-tools/nodeEnv.js";

interface LuanStdioTapStateFile {
  enabled?: boolean;
}

export function isLuanStdioTapDevVisible(): boolean {
  return isEffectiveDevelopmentNodeEnv();
}

export function getLuanStdioTapDevDir(): string {
  return join(getAppConfigDir(), "dev");
}

export function getLuanStdioTapDevLogDir(): string {
  return join(getLuanStdioTapDevDir(), "stdio-traffic");
}

export function getLuanStdioTapDevStatePath(): string {
  return join(getLuanStdioTapDevDir(), "luan-stdio-tap.json");
}

function readStateFile(path: string): LuanStdioTapStateFile {
  if (!existsSync(path)) {
    return {};
  }

  try {
    const parsed = JSON.parse(readFileSync(path, "utf-8")) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as LuanStdioTapStateFile) : {};
  } catch {
    return {};
  }
}

export function readLuanStdioTapDevState(): LuanStdioTapDevState {
  const visible = isLuanStdioTapDevVisible();
  const statePath = getLuanStdioTapDevStatePath();
  const fileState = readStateFile(statePath);
  return {
    enabled: visible && fileState.enabled === true,
    visible,
    logDir: getLuanStdioTapDevLogDir(),
    statePath,
  };
}

export function setLuanStdioTapDevEnabled(enabled: boolean): LuanStdioTapDevState {
  const visible = isLuanStdioTapDevVisible();
  const statePath = getLuanStdioTapDevStatePath();
  mkdirSync(getLuanStdioTapDevDir(), { recursive: true });
  writeFileSync(
    statePath,
    `${JSON.stringify(
      {
        // 开发态 stdio 抓包是高频原始协议帧，只能通过显式开关写旁路文件，避免误进生产日志。
        enabled: visible && enabled,
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
  );
  return readLuanStdioTapDevState();
}
