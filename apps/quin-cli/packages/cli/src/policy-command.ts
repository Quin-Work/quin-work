import { parseArgs } from "node:util";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  ADMX_REGISTRY_KEY_LABEL,
  MACOS_POLICY_PROFILE_EXTENSION,
  buildAdmxTemplate,
  buildMacosPolicyProfile,
} from "@quin/adapters/config";
import { formatJson } from "@quin/core";
import type { RunContext } from "@quin/shared-types";
import type { RunDependencies } from "./cli-types.js";

/**
 * `quin policy templates`（PRD-Quin-Work.md FR-9.11 的命令层）。
 *
 * 托管策略的**下发载体**有两种，管理员要的是文件而不是 API：
 *
 * - Windows：ADMX + 两份 ADML，直接放进 GPMC 的 `PolicyDefinitions`；
 * - macOS：`.mobileconfig` 描述文件，交给 MDM 推送。
 *
 * 这一层守三件事：
 *
 *   ① **先算完再落盘**：策略内容非法时一个文件都不写（半套模板比报错更难查）；
 *   ② **生成侧与读取侧同源**：模板内容是 `buildAdmxTemplate` / `buildMacosPolicyProfile` 的产物，
 *      命令层不自己拼 XML——两处各写一份必然漂移，而漂移的那一份表现为"配了不生效"；
 *   ③ 描述文件**必须给一份策略内容**（`--from`）才生成：它强制的是具体值，不是空模板，
 *      拿用户自己的配置去当管理员策略是危险的默认。
 */

const USAGE = `用法:
  quin policy templates [--out <目录>] [--from <策略.json>] [--json]

  --out <目录>      模板输出目录（默认：当前目录下的 ${"quin-policy-templates"}）
  --from <路径>     给 macOS 描述文件用的策略 JSON（与托管策略文件同一套 schema）
  --json           以 JSON 输出结果

不传 --from 时只生成 Windows 的 ADMX/ADML；macOS 描述文件强制的是**具体值**，
因此要求显式给一份策略内容，而不是替你猜。
`;

const DEFAULT_OUT_DIR = "quin-policy-templates";
const ADMX_FILE = "QuinWork.admx";
const ADML_FILE = "QuinWork.adml";
const MACOS_PROFILE_FILE = `QuinWork${MACOS_POLICY_PROFILE_EXTENSION}`;

export type PolicyCommandDependencies = RunDependencies;

interface TemplateArtifact {
  /** 相对输出目录的路径（用 `/` 分隔，落盘时拼成本地路径）。 */
  readonly relativePath: string;
  readonly content: string;
  readonly note: string;
}

type PlanResult = { readonly ok: true; readonly artifacts: readonly TemplateArtifact[] } | { readonly ok: false; readonly reason: string };

function fail(ctx: RunContext, message: string): number {
  ctx.stderr.write(`${message}\n`);
  return 1;
}

/** 读 `--from` 的策略文件：读不到、不是 JSON、不符合 schema 一律失败（绝不"跳过这一段"）。 */
function readPolicyFile(path: string): { readonly policy: unknown } | { readonly reason: string } {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    return { reason: `策略文件读不到（${path}）：${error instanceof Error ? error.message : String(error)}` };
  }
  try {
    return { policy: JSON.parse(text) as unknown };
  } catch (error) {
    return { reason: `策略文件不是合法 JSON（${path}）：${error instanceof Error ? error.message : String(error)}` };
  }
}

/** 算出要写的全部内容（**不落盘**）：任何一步失败都不会留下半套模板。 */
function planArtifacts(policyPath: string | undefined): PlanResult {
  const admx = buildAdmxTemplate();
  const artifacts: TemplateArtifact[] = [
    { content: admx.admx, note: `Windows 组策略定义（注册表位置 ${ADMX_REGISTRY_KEY_LABEL}）`, relativePath: ADMX_FILE },
    { content: admx.adml["en-US"], note: "英文说明文本", relativePath: `en-US/${ADML_FILE}` },
    { content: admx.adml["zh-CN"], note: "中文说明文本", relativePath: `zh-CN/${ADML_FILE}` },
  ];
  if (policyPath === undefined) return { ok: true, artifacts };

  const read = readPolicyFile(policyPath);
  if (!("policy" in read)) return { ok: false, reason: read.reason };
  const profile = buildMacosPolicyProfile({ policies: read.policy as never });
  if (!profile.ok) return { ok: false, reason: `策略内容不能用作描述文件：${profile.reason}` };
  return {
    ok: true,
    artifacts: [
      ...artifacts,
      {
        content: profile.profile,
        note: `macOS 描述文件（偏好域 ${profile.domain}，${profile.policyKeys.length} 个策略键）`,
        relativePath: MACOS_PROFILE_FILE,
      },
    ],
  };
}

export async function runPolicyCommand(
  ctx: RunContext,
  deps: PolicyCommandDependencies,
  args: readonly string[],
): Promise<number> {
  if (args[0] !== "templates") {
    ctx.stdout.write(USAGE);
    return args.length === 0 || args[0] === "--help" ? 0 : fail(ctx, `未知的 policy 子命令：${args[0]}`);
  }

  let parsed: ReturnType<typeof parseArgs<{ allowPositionals: true; options: typeof OPTIONS }>>;
  try {
    parsed = parseArgs({ allowPositionals: true, args: [...args.slice(1)], options: OPTIONS });
  } catch (error) {
    return fail(ctx, error instanceof Error ? error.message : String(error));
  }
  if (parsed.values.help === true) {
    ctx.stdout.write(USAGE);
    return 0;
  }
  if (parsed.positionals.length > 0) return fail(ctx, `policy templates 不接受位置参数：${parsed.positionals.join(" ")}`);

  const workingDirectory = (deps.cwd ?? process.cwd)();
  const outDirValue = typeof parsed.values.out === "string" ? parsed.values.out : DEFAULT_OUT_DIR;
  const outDir = resolve(workingDirectory, outDirValue);
  const plan = planArtifacts(typeof parsed.values.from === "string" ? resolve(workingDirectory, parsed.values.from) : undefined);
  if (!plan.ok) return fail(ctx, plan.reason);

  const written: string[] = [];
  try {
    for (const artifact of plan.artifacts) {
      const target = join(outDir, ...artifact.relativePath.split("/"));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, artifact.content, "utf8");
      written.push(target);
    }
  } catch (error) {
    return fail(ctx, `写入模板失败：${error instanceof Error ? error.message : String(error)}`);
  }

  if (parsed.values.json === true) {
    ctx.stdout.write(
      `${formatJson({
        files: plan.artifacts.map((artifact) => ({
          note: artifact.note,
          path: join(outDir, ...artifact.relativePath.split("/")),
        })),
        outDir,
        registryKey: ADMX_REGISTRY_KEY_LABEL,
      })}\n`,
    );
    return 0;
  }

  ctx.stdout.write(`已写入 ${written.length} 个模板文件（目录：${outDir}）\n`);
  for (const artifact of plan.artifacts) {
    ctx.stdout.write(`  ${artifact.relativePath}  ${artifact.note}\n`);
  }
  if (typeof parsed.values.from !== "string") {
    ctx.stdout.write(`未生成 macOS 描述文件：加 --from <策略.json> 才会生成（描述文件强制的是具体值）。\n`);
  } else {
    ctx.stdout.write(`把 ${MACOS_PROFILE_FILE} 交给 MDM 推送，或在本机用 profiles install -path 安装。\n`);
  }
  return 0;
}

const OPTIONS = {
  from: { type: "string" },
  help: { type: "boolean" },
  json: { type: "boolean" },
  out: { type: "string" },
} as const;

export const POLICY_TEMPLATES_USAGE = USAGE;
