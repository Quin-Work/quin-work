import { FolderSearch, Loader2, TriangleAlert } from "lucide-react";
import type { ImportConflictMode } from "@quin/shared/legacy-import";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useLegacyDataImport } from "@/hooks/useLegacyDataImport.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

const CONFLICT_MODES: readonly ImportConflictMode[] = ["skip", "merge", "overwrite"];
const REPORT_PREVIEW_LIMIT = 20;

/**
 * 设置页「数据」分节里的旧数据一次性导入（PRD-Quin-Work.md 3.8 入口②）。
 * 与同分节的 Claude 迁移并列；重活在同名 hook 与服务侧，本组件只管表单与报告呈现。
 */
export function LegacyImportSection({
  workspacePath,
  workspaceIdentity,
}: {
  workspacePath: string | null;
  workspaceIdentity?: string;
}) {
  const { intl } = useQuinIntl();
  const {
    defaults,
    sourceDirInput,
    setSourceDirInput,
    includeCredentials,
    setIncludeCredentials,
    conflictMode,
    setConflictMode,
    isRunning,
    isRollingBack,
    error,
    report,
    rolledBackTargetDir,
    inspect,
    run,
    rollback,
  } = useLegacyDataImport({
    workspacePath,
    ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
  });
  const confirmDialog = useConfirmDialog();

  const sourceIssue = defaults?.sourceIssue ?? null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "settings.legacyImport.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "settings.legacyImport.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="legacy-import-source">
            {intl.formatMessage({ id: "settings.legacyImport.sourceLabel" })}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="legacy-import-source"
              value={sourceDirInput}
              onChange={(event) => setSourceDirInput(event.target.value)}
              placeholder={intl.formatMessage({ id: "settings.legacyImport.sourcePlaceholder" })}
            />
            <Button
              type="button"
              variant="outline"
              disabled={isRunning}
              onClick={() => void inspect(sourceDirInput)}
            >
              <FolderSearch className="size-4" />
              {intl.formatMessage({ id: "settings.legacyImport.inspect" })}
            </Button>
          </div>
          {defaults ? (
            <p className="text-text-secondary text-xs">
              {intl.formatMessage(
                { id: "settings.legacyImport.targetHint" },
                { target: defaults.targetDir },
              )}
            </p>
          ) : null}
        </div>

        {sourceIssue ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>
              {intl.formatMessage({ id: "settings.legacyImport.unsupportedTitle" })}
            </AlertTitle>
            <AlertDescription>{sourceIssue}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col gap-2">
          <Label>{intl.formatMessage({ id: "settings.legacyImport.conflictLabel" })}</Label>
          <Select
            value={conflictMode}
            onValueChange={(value) => setConflictMode(value as ImportConflictMode)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONFLICT_MODES.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {intl.formatMessage({ id: `settings.legacyImport.conflict.${mode}` })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            id="legacy-import-credentials"
            checked={includeCredentials}
            onCheckedChange={(checked) => setIncludeCredentials(checked === true)}
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="legacy-import-credentials">
              {intl.formatMessage({ id: "settings.legacyImport.credentialsLabel" })}
            </Label>
            <p className="text-text-secondary text-xs">
              {intl.formatMessage({ id: "settings.legacyImport.credentialsHint" })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isRunning || sourceIssue !== null}
            onClick={() => void run(true)}
          >
            {intl.formatMessage({ id: "settings.legacyImport.preview" })}
          </Button>
          <Button
            type="button"
            disabled={isRunning || sourceIssue !== null}
            onClick={() => void run(false)}
          >
            {isRunning ? <Loader2 className="size-4 animate-spin" /> : null}
            {intl.formatMessage({ id: "settings.legacyImport.start" })}
          </Button>
        </div>

        {error ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>
              {intl.formatMessage({ id: "settings.legacyImport.errorTitle" })}
            </AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {report ? (
          <div className="flex flex-col gap-1 rounded-md border border-border p-3 text-xs">
            <p className="text-text-primary font-medium">
              {intl.formatMessage({
                id: report.dryRun
                  ? "settings.legacyImport.reportTitleDryRun"
                  : "settings.legacyImport.reportTitle",
              })}
            </p>
            <p className="text-text-secondary">
              {intl.formatMessage(
                { id: "settings.legacyImport.reportCounts" },
                {
                  copied: report.copiedCount,
                  skipped: report.skippedCount,
                  failed: report.failedCount,
                },
              )}
            </p>
            {report.snapshotDir ? (
              <p className="text-text-secondary break-all">
                {intl.formatMessage(
                  { id: "settings.legacyImport.reportSnapshot" },
                  { snapshot: report.snapshotDir },
                )}
              </p>
            ) : null}
            {report.failed.length > 0 ? (
              <ul className="text-text-secondary flex flex-col gap-0.5">
                {report.failed.slice(0, REPORT_PREVIEW_LIMIT).map((item) => (
                  <li key={item.path} className="break-all">
                    {item.path}: {item.reason}
                  </li>
                ))}
              </ul>
            ) : null}
            {/* 回滚覆盖目标目录，属破坏性操作：先确认再执行（PRD 3.8 的回滚入口）。 */}
            {report.snapshotDir && !report.dryRun ? (
              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isRollingBack}
                  onClick={async () => {
                    const confirmed = await confirmDialog({
                      title: intl.formatMessage({
                        id: "settings.legacyImport.rollbackConfirmTitle",
                      }),
                      description: intl.formatMessage(
                        { id: "settings.legacyImport.rollbackConfirmDescription" },
                        { target: report.targetDir },
                      ),
                    });
                    if (confirmed) {
                      await rollback(report.snapshotDir as string);
                    }
                  }}
                >
                  {isRollingBack ? <Loader2 className="size-4 animate-spin" /> : null}
                  {intl.formatMessage({ id: "settings.legacyImport.rollback" })}
                </Button>
              </div>
            ) : null}
            {rolledBackTargetDir ? (
              <p className="text-text-secondary break-all">
                {intl.formatMessage(
                  { id: "settings.legacyImport.rollbackDone" },
                  { target: rolledBackTargetDir },
                )}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
