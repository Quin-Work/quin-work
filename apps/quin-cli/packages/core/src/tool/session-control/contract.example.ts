import type { CliSessionControl, CliTrustedContext } from "@quin/session-control/contracts";
import type { SessionControlBinding } from "./contract.js";

export function bindCliSessionControl(
  control: CliSessionControl,
  trusted: CliTrustedContext,
): SessionControlBinding {
  return { kind: "cli", control, context: () => trusted };
}
