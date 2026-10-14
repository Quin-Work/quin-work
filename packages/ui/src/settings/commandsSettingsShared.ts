import {
  QUIN_AGENT_PROVIDER,
  QUIN_COMMAND_AGENT_SOURCES,
  type QuinProvider,
  type CommandAgentSource,
} from "@quin/shared";

export const COMMAND_AGENT_SOURCES = [
  ...QUIN_COMMAND_AGENT_SOURCES,
] as const satisfies readonly CommandAgentSource[];

export const COMMAND_AGENT_SOURCE_META: Record<
  CommandAgentSource,
  {
    labelId: string;
    provider: QuinProvider;
    pathHint: string;
  }
> = {
  quinAgent: {
    labelId: "settings.commands.source.quinAgent",
    pathHint: "~/.quin/commands",
    provider: QUIN_AGENT_PROVIDER,
  },
};
