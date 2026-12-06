import { parseArgs } from "node:util";
export const parseGlobalArgs = (argv) => parseArgs({
    allowPositionals: true,
    args: argv,
    options: {
        help: {
            short: "h",
            type: "boolean",
        },
        json: {
            type: "boolean",
        },
        "output-format": {
            type: "string",
        },
        "no-color": {
            type: "boolean",
        },
        "no-browser": {
            type: "boolean",
        },
        "browser-use": {
            type: "string",
        },
        "browser-executable": {
            type: "string",
        },
        "browser-state": {
            type: "string",
        },
        "no-browser-state": {
            type: "boolean",
        },
        prompt: {
            short: "p",
            type: "string",
        },
        "memory-bench": {
            type: "boolean",
        },
        attach: {
            multiple: true,
            type: "string",
        },
        cwd: {
            type: "string",
        },
        locale: {
            type: "string",
        },
        resume: {
            type: "string",
        },
        // 仅供 `quin evolution policy` 使用。
        enable: {
            type: "boolean",
        },
        disable: {
            type: "boolean",
        },
        target: {
            type: "string",
        },
        "target-replace": {
            type: "boolean",
        },
        continue: {
            short: "c",
            type: "boolean",
        },
        force: {
            short: "f",
            type: "boolean",
        },
        "force-mcs": {
            type: "boolean",
        },
        "toolsearch-mode": {
            type: "string",
        },
        "agent-always-background": {
            type: "string",
        },
        "total-tokens-reminder": {
            type: "string",
        },
        mode: {
            type: "string",
        },
        verbose: {
            type: "boolean",
        },
        version: {
            short: "v",
            type: "boolean",
        },
        "prepare-storage": { type: "boolean" },
        stdio: {
            type: "boolean",
        },
        surface: {
            type: "string",
        },
        "workflow-mode": {
            type: "string",
        },
        // `quin plugins` 子命令旗标：strict 解析器要求
        // 在全局注册，run.ts 收集后透传给 plugins-command，不污染其他命令的选项语义。
        all: {
            short: "a",
            type: "boolean",
        },
        available: {
            type: "boolean",
        },
        "keep-data": {
            type: "boolean",
        },
        // 仅供 `quin import` 使用。在全局注册以通过 strict 解析，其他命令会忽略。
        // 注意不能复用 `target`：`target` 已被 headless prompt 模式占用，其判断早于命令路由。
        source: {
            type: "string",
        },
        // @brand-check-exempt: 这个旗标名就是 PRD 3.8 规定的导入来源标识，改了它命令就不对（旧品牌作为输入源）
        // PRD 3.8 写的是 `quin import --from-zcode [path]`，实现里最早叫 `--source`。
        // 两个都收：新名字对齐 PRD（也更说明"从哪来"），旧名字继续服务既有脚本与文档。
        // @brand-check-exempt: 同上——旗标名本身必须带旧品牌字样，它是"从哪里导入"的标识
        "from-zcode": {
            type: "string",
        },
        "data-dir": {
            type: "string",
        },
        "include-credentials": {
            type: "boolean",
        },
        "on-conflict": {
            type: "string",
        },
        "dry-run": {
            type: "boolean",
        },
        // 仅供 `quin evolution` 使用：统计窗口天数与声明式资产所在的工作区根。
        days: {
            type: "string",
        },
        root: {
            type: "string",
        },
        response: {
            type: "string",
        },
        // 仅供 `quin memory` 使用：导出格式、导出目标、以及清空的显式确认。
        format: {
            type: "string",
        },
        out: {
            type: "string",
        },
        yes: {
            type: "boolean",
        },
        // 仅供 `quin memory journal` 使用：看最近几次巡检。
        limit: {
            type: "string",
        },
        // 仅供 `quin memory sweep` 使用：真正执行淘汰（缺省只出计划）。
        apply: {
            type: "boolean",
        },
        // 仅供 `quin usage recost` 使用：重算窗口的上下界（毫秒时间戳或 ISO-8601）。
        since: {
            type: "string",
        },
        // 仅供 `quin usage export` 使用（FR-10.11）：导出哪一份明细（text / media）。
        what: {
            type: "string",
        },
        until: {
            type: "string",
        },
        // 仅供 `quin bot` 使用：平台、Bot 令牌、工作区与允许指挥 bot 的用户。
        platform: {
            type: "string",
        },
        token: {
            type: "string",
        },
        // 仅供 `quin bot` 使用：飞书 / Lark / 钉钉这类"App ID + Secret"型平台的自建应用凭据。
        "app-id": {
            type: "string",
        },
        "app-secret": {
            type: "string",
        },
        // 仅供 `quin bot serve --platform wecom` 使用：自建应用的 AgentId、回调 Token、
        // EncodingAESKey 与本地回调端口（公网入口由用户自己转发到这里）。
        "agent-id": {
            type: "string",
        },
        "callback-token": {
            type: "string",
        },
        "aes-key": {
            type: "string",
        },
        port: {
            type: "string",
        },
        // 仅供 `quin bot serve --platform whatsapp` 使用：Meta 应用 Secret（验签）。
        "signing-secret": {
            type: "string",
        },
        // 仅供 `quin bot serve --platform teams` 使用：Azure 租户 id。
        "tenant-id": {
            type: "string",
        },
        workspace: {
            type: "string",
        },
        "allow-user": {
            type: "string",
            multiple: true,
        },
        // 仅供 `quin evolution propose` 使用：把提示词交给本机 Agent 生成。
        "via-agent": {
            type: "boolean",
        },
        // 仅供 `quin evolution replay` 使用：行为回放与其提示词清单。
        behavior: {
            type: "boolean",
        },
        prompts: {
            type: "string",
        },
        rollback: {
            type: "string",
        },
        scope: {
            short: "s",
            type: "string",
        },
        sparse: {
            multiple: true,
            type: "string",
        },
    },
    strict: true,
});
/** 入口与命令路由复用同一参数定义，不能把 prompt/cwd 的值误当成协议命令。 */
export function isProtocolServerInvocation(argv) {
    try {
        const parsed = parseGlobalArgs(argv);
        return (parsed.values.prompt === undefined &&
            parsed.values.target === undefined &&
            !parsed.values.help &&
            !parsed.values.version &&
            (parsed.positionals[0] === "app-server" || parsed.positionals[0] === "agent-server"));
    }
    catch {
        // 无效参数由 run 格式化；明确的协议命令仍保护 stdout。
        return argv[0] === "app-server" || argv[0] === "agent-server";
    }
}
const DISALLOWED_TOOLS_FLAGS = new Set(["--disallowedTools", "--disallowed-tools"]);
export const extractDisallowedToolsArgs = (argv) => {
    const args = [];
    const values = [];
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        const equalsMatch = arg.match(/^(--disallowedTools|--disallowed-tools)=(.*)$/);
        if (equalsMatch) {
            values.push(equalsMatch[2] ?? "");
            continue;
        }
        if (!DISALLOWED_TOOLS_FLAGS.has(arg)) {
            args.push(arg);
            continue;
        }
        let consumed = false;
        while (index + 1 < argv.length && !isCliOptionToken(argv[index + 1])) {
            values.push(argv[index + 1]);
            index += 1;
            consumed = true;
        }
        if (!consumed) {
            throw new Error(`${arg} requires at least one tool.`);
        }
    }
    return {
        args,
        toolDisallowlist: normalizeCliToolRuleList(values),
    };
};
const isCliOptionToken = (value) => value === "--" || /^-[^-]?|^--/.test(value);
const normalizeCliToolRuleList = (values) => {
    const normalized = [];
    const seen = new Set();
    for (const value of values) {
        for (const part of splitCliToolRules(value)) {
            const rule = normalizeCliToolRule(part);
            if (!rule || seen.has(rule))
                continue;
            seen.add(rule);
            normalized.push(rule);
        }
    }
    return normalized.length > 0 ? normalized : undefined;
};
const splitCliToolRules = (value) => {
    const rules = [];
    let current = "";
    let inToolArgs = false;
    const flush = () => {
        const rule = current.trim();
        if (rule)
            rules.push(rule);
        current = "";
    };
    for (const char of value) {
        switch (char) {
            case "(":
                inToolArgs = true;
                current += char;
                break;
            case ")":
                inToolArgs = false;
                current += char;
                break;
            case ",":
                if (inToolArgs) {
                    current += char;
                }
                else {
                    flush();
                }
                break;
            case " ":
                if (inToolArgs) {
                    current += char;
                }
                else {
                    flush();
                }
                break;
            default:
                current += char;
                break;
        }
    }
    flush();
    return rules;
};
const normalizeCliToolRule = (rule) => {
    if (!rule)
        return "";
    if (rule === "web_search")
        return "WebSearch";
    if (rule.startsWith("web_search("))
        return `WebSearch${rule.slice("web_search".length)}`;
    return rule;
};
