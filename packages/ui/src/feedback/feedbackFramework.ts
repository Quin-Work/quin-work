import {
  DEFAULT_FEEDBACK_TICKET_FRAMEWORK,
  type QuinProvider,
  type FeedbackTicketFramework,
} from "@quin/shared";

export function inferFeedbackFrameworkFromAgentProvider(
  _provider: QuinProvider | null | undefined,
): FeedbackTicketFramework {
  return DEFAULT_FEEDBACK_TICKET_FRAMEWORK;
}
