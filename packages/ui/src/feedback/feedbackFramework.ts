import {
  DEFAULT_FEEDBACK_TICKET_FRAMEWORK,
  type LuanProvider,
  type FeedbackTicketFramework,
} from "@luan/shared";

export function inferFeedbackFrameworkFromAgentProvider(
  _provider: LuanProvider | null | undefined,
): FeedbackTicketFramework {
  return DEFAULT_FEEDBACK_TICKET_FRAMEWORK;
}
