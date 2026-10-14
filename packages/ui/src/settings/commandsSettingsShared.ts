import {
  LUAN_AGENT_PROVIDER,
  LUAN_COMMAND_AGENT_SOURCES,
  type LuanProvider,
  type CommandAgentSource,
} from "@luan/shared";

export const COMMAND_AGENT_SOURCES = [
  ...LUAN_COMMAND_AGENT_SOURCES,
] as const satisfies readonly CommandAgentSource[];

export const COMMAND_AGENT_SOURCE_META: Record<
  CommandAgentSource,
  {
    labelId: string;
    provider: LuanProvider;
    pathHint: string;
  }
> = {
  luanAgent: {
    labelId: "settings.commands.source.luanAgent",
    pathHint: "~/.luan/commands",
    provider: LUAN_AGENT_PROVIDER,
  },
};
