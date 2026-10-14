/**
 * 产物卡片的选择语义（纯函数）。
 *
 * 卡片的指针事件到不了引擎：它们是 DOM（React 组件）盖在 canvas 上，事件被卡片自己吃掉。
 * 所以"点谁、加不加入选择、拖动哪些"这套规则放在这里，由宿主调用——
 * 与引擎内部形状的选择语义保持一致，但可以在没有 DOM 的用例里钉住。
 */

export interface ArtifactDragTargetsInput {
  /** 按住 Shift 时是"加入/移出选择"，否则是"只选这个"。 */
  readonly additive: boolean;
  readonly clickedId: string;
  readonly selection: readonly string[];
}

/**
 * 按下卡片时要选择的 id 集合（也就是随后要一起拖动的集合）。
 *
 * 三条与主流画板一致的行为：
 * - 点未选中的卡片 → 只选它（拖动它自己）；
 * - 点已选中的卡片（不按 Shift）→ **保持整组选择**，于是能拖动一整组；
 * - Shift 点 → 加入或移出选择；移出后若一个不剩，就没有可拖的东西（返回空数组）。
 */
export function artifactDragTargets(input: ArtifactDragTargetsInput): string[] {
  const { additive, clickedId, selection } = input;
  const selected = new Set(selection);
  if (!additive) {
    return selected.has(clickedId) ? [...selection] : [clickedId];
  }
  if (selected.has(clickedId)) {
    return selection.filter((id) => id !== clickedId);
  }
  return [...selection, clickedId];
}

/** 卡片是否显示为选中态（拖动中的组整体高亮）。 */
export function isArtifactSelected(id: string, selection: readonly string[]): boolean {
  return selection.includes(id);
}
