import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { QuinStdioTapDevState } from "@quin/shared";
import { getAppConfigDir } from "#src/paths.js";
import { isEffectiveDevelopmentNodeEnv } from "#src/runtime-tools/nodeEnv.js";

interface QuinStdioTapStateFile {
  enabled?: boolean;
}

export function isQuinStdioTapDevVisible(): boolean {
  return isEffectiveDevelopmentNodeEnv();
}

export function getQuinStdioTapDevDir(): string {
  return join(getAppConfigDir(), "dev");
}

export function getQuinStdioTapDevLogDir(): string {
  return join(getQuinStdioTapDevDir(), "stdio-traffic");
}

export function getQuinStdioTapDevStatePath(): string {
  return join(getQuinStdioTapDevDir(), "quin-stdio-tap.json");
}

function readStateFile(path: string): QuinStdioTapStateFile {
  if (!existsSync(path)) {
    return {};
  }

  try {
    const parsed = JSON.parse(readFileSync(path, "utf-8")) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as QuinStdioTapStateFile) : {};
  } catch {
    return {};
  }
}

export function readQuinStdioTapDevState(): QuinStdioTapDevState {
  const visible = isQuinStdioTapDevVisible();
  const statePath = getQuinStdioTapDevStatePath();
  const fileState = readStateFile(statePath);
  return {
    enabled: visible && fileState.enabled === true,
    visible,
    logDir: getQuinStdioTapDevLogDir(),
    statePath,
  };
}

export function setQuinStdioTapDevEnabled(enabled: boolean): QuinStdioTapDevState {
  const visible = isQuinStdioTapDevVisible();
  const statePath = getQuinStdioTapDevStatePath();
  mkdirSync(getQuinStdioTapDevDir(), { recursive: true });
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
  return readQuinStdioTapDevState();
}
