const LUAN_PROCESS_PREFIX = "luan";
const MAX_PROCESS_NAME_SEGMENT_LENGTH = 24;

function sanitizeProcessNameSegment(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, MAX_PROCESS_NAME_SEGMENT_LENGTH);
}

function joinLuanProcessName(...segments: Array<string | null | undefined>): string {
  const sanitizedSegments = segments
    .map((segment) => sanitizeProcessNameSegment(segment))
    .filter((segment): segment is string => Boolean(segment));
  return [LUAN_PROCESS_PREFIX, ...sanitizedSegments].join("-");
}

function pickWorkspaceTag(workspacePath: string | null | undefined): string | undefined {
  const trimmedPath = workspacePath?.trim();
  if (!trimmedPath) {
    return undefined;
  }

  const parts = trimmedPath.split(/[\\/]+/).filter(Boolean);
  return parts.at(-1) ?? trimmedPath;
}

export function formatLuanMainProcessName(): string {
  return joinLuanProcessName("main");
}

export function formatLuanGpuProcessName(): string {
  return joinLuanProcessName("gpu");
}

export function formatLuanHostProcessName(label?: string): string {
  return joinLuanProcessName("host", label);
}

export function formatLuanRendererProcessName(windowTitle?: string): string {
  const normalizedTitle = windowTitle?.trim();
  if (!normalizedTitle || normalizedTitle === "Luan") {
    return joinLuanProcessName("renderer", "main");
  }

  if (normalizedTitle === "Resource Manager") {
    return joinLuanProcessName("renderer", "resource-manager");
  }

  const remoteWindowPrefix = "Luan - ";
  if (normalizedTitle.startsWith(remoteWindowPrefix)) {
    return joinLuanProcessName(
      "renderer",
      "remote",
      normalizedTitle.slice(remoteWindowPrefix.length),
    );
  }

  return joinLuanProcessName("renderer", normalizedTitle);
}

export function formatLuanAgentProcessName(provider: string, workspacePath?: string): string {
  return joinLuanProcessName("agent", provider, pickWorkspaceTag(workspacePath));
}

export function formatLuanUtilityProcessName(name?: string, type = "utility"): string {
  return joinLuanProcessName(type, name);
}
