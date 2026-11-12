import { getQuinCopy } from "@quin/i18n";
import { randomUUID } from "node:crypto";
export function buildLoginSelection(locale) {
    const copy = getQuinCopy(locale).tui.loginSetup;
    return {
        emptyMessage: copy.emptyMessage,
        filterable: false,
        help: copy.help,
        items: [
            {
                command: "/login zai-coding-plan",
                id: "zai-coding-plan",
                keywords: ["zai", "oauth", "coding", "plan"],
                pending: {
                    cancelStatus: copy.pending.cancelStatus,
                    help: copy.pending.help,
                    primary: copy.options.zaiOauth.pendingPrimary,
                    secondary: copy.options.zaiOauth.pendingSecondary,
                    status: copy.pending.status,
                },
                primary: copy.options.zaiOauth.primary,
                secondary: copy.options.zaiOauth.secondary,
            },
            {
                command: "/login bigmodel-coding-plan",
                id: "bigmodel-coding-plan",
                keywords: ["bigmodel", "oauth", "coding", "plan"],
                pending: {
                    cancelStatus: copy.pending.cancelStatus,
                    help: copy.pending.help,
                    primary: copy.options.bigmodelOauth.pendingPrimary,
                    secondary: copy.options.bigmodelOauth.pendingSecondary,
                    status: copy.pending.status,
                },
                primary: copy.options.bigmodelOauth.primary,
                secondary: copy.options.bigmodelOauth.secondary,
            },
        ],
        prompt: copy.prompt,
        title: copy.title,
    };
}
export function loginSetupResponse(locale) {
    return getQuinCopy(locale).tui.loginSetup.response;
}
export function formatLoginResult(result) {
    const label = result.user.name || result.user.email || result.user.user_id;
    const browserNote = result.browser && !result.browser.opened
        ? `\nBrowser open failed: ${result.browser.reason ?? "unknown error"}`
        : "";
    return [`Signed in as ${label}.`, `Credentials: ${result.credentialsPath}${browserNote}`].join("\n");
}
export async function emitLoginAuthorizeMessage(options, authorizeUrl, providerName, session) {
    const onEvent = options.onEvent;
    if (!onEvent)
        return;
    await onEvent({
        id: `local-login-authorize-${randomUUID()}`,
        payload: {
            content: [
                `Open this URL to sign in with ${providerName}:`,
                "",
                authorizeUrl,
                "",
                "After authorization, return here and I will finish the login automatically.",
            ].join("\n"),
        },
        sequenceNumber: 0,
        sessionId: session.sessionId,
        timestamp: new Date(),
        traceId: session.traceId,
        type: "assistant_message",
    });
}
