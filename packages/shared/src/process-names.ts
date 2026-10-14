const QUIN_PROCESS_PREFIX = "quin";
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

function joinQuinProcessName(...segments: Array<string | null | undefined>): string {
  const sanitizedSegments = segments
    .map((segment) => sanitizeProcessNameSegment(segment))
    .filter((segment): segment is string => Boolean(segment));
  return [QUIN_PROCESS_PREFIX, ...sanitizedSegments].join("-");
}

function pickWorkspaceTag(workspacePath: string | null | undefined): string | undefined {
  const trimmedPath = workspacePath?.trim();
  if (!trimmedPath) {
    return undefined;
  }

  const parts = trimmedPath.split(/[\\/]+/).filter(Boolean);
  return parts.at(-1) ?? trimmedPath;
}

export function formatQuinMainProcessName(): string {
  return joinQuinProcessName("main");
}

export function formatQuinGpuProcessName(): string {
  return joinQuinProcessName("gpu");
}

export function formatQuinHostProcessName(label?: string): string {
  return joinQuinProcessName("host", label);
}

export function formatQuinRendererProcessName(windowTitle?: string): string {
  const normalizedTitle = windowTitle?.trim();
  if (!normalizedTitle || normalizedTitle === "Quin") {
    return joinQuinProcessName("renderer", "main");
  }

  if (normalizedTitle === "Resource Manager") {
    return joinQuinProcessName("renderer", "resource-manager");
  }

  const remoteWindowPrefix = "Quin - ";
  if (normalizedTitle.startsWith(remoteWindowPrefix)) {
    return joinQuinProcessName(
      "renderer",
      "remote",
      normalizedTitle.slice(remoteWindowPrefix.length),
    );
  }

  return joinQuinProcessName("renderer", normalizedTitle);
}

export function formatQuinAgentProcessName(provider: string, workspacePath?: string): string {
  return joinQuinProcessName("agent", provider, pickWorkspaceTag(workspacePath));
}

export function formatQuinUtilityProcessName(name?: string, type = "utility"): string {
  return joinQuinProcessName(type, name);
}
