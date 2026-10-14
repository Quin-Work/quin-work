import { type ImageSafetySettings } from "@quin/shared";

/**
 * 生成内容过滤设置的**草稿转换**（PRD-Quin-Work.md FR-15.10）。
 *
 * 抽成纯函数是为了能被测：设置界面的组件本身要跑在浏览器里（本仓库的 UI 用例不做组件渲染），
 * 而这里的边界——"开着但没填地址""阈值留空""越界阈值""地址前后空格"——恰恰是最容易出错的部分。
 *
 * 两条刻意的口径：
 * - **开着但没填地址仍然照存**（界面提示"还差地址"）。偷偷把开关关掉当作"修正用户的输入"，
 *   会让用户以为设置没保存；
 * - **阈值留空 = 用默认值**，而不是"没有阈值"：后者会让所有分数都比不出来。
 */

export interface ImageSafetyDraft {
  readonly classifierUrl: string;
  readonly enabled: boolean;
  readonly threshold: string;
}

export function imageSafetyDraftFrom(settings: ImageSafetySettings | undefined): ImageSafetyDraft {
  return {
    classifierUrl: settings?.classifierUrl ?? "",
    enabled: settings?.enabled === true,
    threshold: settings?.threshold === undefined ? "" : String(settings.threshold),
  };
}

/** 越界阈值**夹到 0–1**而不是拒绝保存：那是笔误，不是恶意输入。 */
export function imageSafetySettingsFrom(draft: ImageSafetyDraft): ImageSafetySettings {
  const url = draft.classifierUrl.trim();
  const trimmedThreshold = draft.threshold.trim();
  const parsed = trimmedThreshold === "" ? undefined : Number(trimmedThreshold);
  const threshold =
    parsed === undefined || Number.isNaN(parsed) ? undefined : Math.min(1, Math.max(0, parsed));
  return {
    enabled: draft.enabled,
    ...(url === "" ? {} : { classifierUrl: url }),
    ...(threshold === undefined ? {} : { threshold }),
  };
}

/** 界面提示用：开着但没地址时，生成会被直接拒绝（不是"照常出图"）。 */
export function imageSafetyMissingClassifierUrl(settings: ImageSafetySettings): boolean {
  return settings.enabled && (settings.classifierUrl ?? "").trim() === "";
}
