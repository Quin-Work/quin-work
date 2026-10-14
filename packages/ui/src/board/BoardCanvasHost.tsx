import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SIDE_BY_SIDE_MAX, SIDE_BY_SIDE_MIN } from "./boardSideBySide.js";
import { boardContextItems } from "./boardContextItems.js";
import { cardsInViewport } from "./boardCulling.js";
import { useBoardPinSelection } from "./useBoardPinSelection.js";
import { BoardArtifactLayer } from "./BoardArtifactLayer.js";
import { BoardCompareDialog } from "./BoardCompareDialog.js";
import { BoardEmptyState } from "./BoardEmptyState.js";
import { BoardTextEditor } from "./BoardTextEditor.js";
import { boardListNodes } from "./boardListNodes.js";
import { BoardSearchField } from "./BoardSearchField.js";
import { BoardToolBar } from "./BoardToolBar.js";
import { resetZoomCamera, viewportPageBounds } from "./engine/editor/camera.js";
import { MIN_GROUP_MEMBERS, hasGroupedSelection } from "./engine/editor/groups.js";
import { isHidden, isVisible } from "./engine/editor/visibility.js";
import { useBoardArrange } from "./useBoardArrange.js";
import { useBoardArtifactDrag } from "./useBoardArtifactDrag.js";
import { useBoardFilterMenu } from "./useBoardFilterMenu.js";
import { useBoardImageExport } from "./useBoardImageExport.js";
import { useBoardNodeListExport } from "./useBoardNodeListExport.js";
import { useBoardRecordActions } from "./useBoardRecordActions.js";
import { useBoardSnapshotSave } from "./useBoardSnapshotSave.js";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { dispatchCanvasAddToChat } from "@/lib/canvasContext.js";
import { BoardActionRail } from "@/board/BoardActionRail.js";
import { useBoardAppearance } from "@/board/useBoardAppearance.js";
import { useBoardEditorInstance } from "@/board/useBoardEditorInstance.js";
import { useBoardQuickActions } from "@/board/useBoardQuickActions.js";
import { useBoardSearchControls } from "@/board/useBoardSearchControls.js";
import { BoardDockMenu } from "@/board/BoardDockMenu.js";
import { useBoardImageInsert } from "@/board/useBoardImageInsert.js";
import type { BoardCanvasPersistence } from "./useBoardCanvasPersistence.js";

/**
 * 画板宿主（Quickdraw 引擎 × Luan 产物节点）。
 * 官方对齐的 chrome：顶部居中文档胶囊、左侧竖排动作栏（垂直居中）、底部 dock + ⋮ 菜单。
 */

export interface BoardCanvasHostProps {
  readonly appTheme?: "light" | "dark" | undefined;
  readonly canvasName?: string | undefined;
  readonly canvasPicker?: ReactNode;
  readonly items: readonly CanvasArtifactItem[];
  readonly persistence?: BoardCanvasPersistence | undefined;
  readonly scopeKey: string;
  readonly workspaceIdentity?: string | undefined;
  readonly workspacePath?: string | undefined;
}

export function BoardCanvasHost({
  appTheme = "dark",
  canvasName,
  canvasPicker,
  items,
  persistence,
  scopeKey,
  workspaceIdentity,
  workspacePath,
}: BoardCanvasHostProps) {
  const { intl } = useLuanIntl();
  const label = (id: string) => intl.formatMessage({ id });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [version, setVersion] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState<string>("select");
  const [selection, setSelection] = useState<readonly string[]>([]);
  const { appearance, changeBackground, changeThemeMode, preferences, theme, toggleSnap } =
    useBoardAppearance({ appTheme });
  // 【稳定引用】bumpVersion 进了引擎创建 effect 的依赖——每次 render 新建函数会让引擎
  // 被反复销毁重建，表现为画布卡死（已修复的根因，勿改回内联箭头）。
  const bumpVersion = useCallback(() => setVersion((current) => current + 1), []);
  const { editor, store } = useBoardEditorInstance({
    appearance,
    background: preferences.background,
    bumpVersion,
    containerRef,
    items,
    overlayRef,
    persistence,
    scopeKey,
    setSelection,
    setTool,
    setZoom,
    snap: preferences.snap,
    theme,
  });
  const imageInsert = useBoardImageInsert({
    containerRef,
    editor,
    onInserted: bumpVersion,
  });
  const search = useBoardSearchControls({ editor, store });
  const quick = useBoardQuickActions({
    bumpVersion,
    ...(canvasName === undefined ? {} : { canvasName }),
    editor,
    selection,
    store,
  });

  const [compareOpen, setCompareOpen] = useState(false);
  const compareItems = items.filter((item) => selection.includes(item.id));
  const compareReady =
    compareItems.length >= SIDE_BY_SIDE_MIN && compareItems.length <= SIDE_BY_SIDE_MAX;

  const actions = useBoardRecordActions({ editor, selection, store, version });
  const pinning = useBoardPinSelection({ items, scopeKey, selection, store, version });
  const contextItems = useMemo(
    () => boardContextItems({ items, selection, store }),
    [items, selection, store, version],
  );

  const addToChatContext = (): void => {
    if (workspacePath === undefined || contextItems.length === 0) return;
    dispatchCanvasAddToChat({
      items: contextItems,
      workspacePath,
      ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
    });
  };

  const { kindOptions, selectKind, selectSession, sessionOptions } = useBoardFilterMenu({
    editor,
    items,
    label: (id) => intl.formatMessage({ id }),
    store,
    version,
  });

  const resetZoom = (): void => {
    if (editor === null) return;
    editor.setCamera(resetZoomCamera(editor.camera, editor.viewSize()));
  };

  // 文字 / 便签就地编辑：引擎建形或双击命中时经 text-edit 事件把形状 id 交到这里。
  const [textEditingId, setTextEditingId] = useState<string | null>(null);
  useEffect(() => {
    if (editor === null) return undefined;
    return editor.on("text-edit", (shapeId) => {
      editor.setTool("select");
      setTextEditingId(shapeId);
    });
  }, [editor]);

  const closeTextEditor = (): void => {
    setTextEditingId(null);
    setVersion((current) => current + 1);
  };

  useBoardSnapshotSave({
    ...(persistence === undefined ? {} : { persistence }),
    scopeKey,
    store,
  });

  useEffect(() => store.listenHistory(() => setVersion((current) => current + 1)), [store]);

  const artifactRecords = store
    .all()
    .filter((record) => record.typeName === "artifact" && isVisible(record));
  const { draggingIds, onCardPointerDown } = useBoardArtifactDrag({
    editor,
    snap: preferences.snap,
    store,
  });
  const visibleArtifactRecords =
    editor === null
      ? artifactRecords
      : cardsInViewport(artifactRecords, viewportPageBounds(editor.camera, editor.viewSize()));
  const arrange = useBoardArrange({ editor, store });
  const listNodes = useMemo(
    () => boardListNodes({ items, label: (id) => intl.formatMessage({ id }), store }),
    [intl, items, store, version],
  );
  const { exportNodeList } = useBoardNodeListExport({
    ...(canvasName === undefined ? {} : { canvasName }),
    nodes: listNodes,
    selection,
  });
  const { exportImage } = useBoardImageExport({
    ...(canvasName === undefined ? {} : { canvasName }),
    cards: listNodes,
    editor,
    selection,
    store,
  });
  const isEmptyBoard = store
    .all()
    .every((record) => isHidden(record) && record.groupCollapsed !== true);

  // dock ⋮ 菜单：状态与动作的所有权在宿主，清单本身在 BoardDockMenu（max-lines 拆分）。
  const boardMenu = (
    <BoardDockMenu
      background={preferences.background}
      canAddToContext={contextItems.length > 0}
      canCompareView={compareReady}
      canExport={listNodes.length > 0}
      canGroup={selection.length >= MIN_GROUP_MEMBERS}
      canHide={selection.length > 0}
      canToggleLock={selection.length > 0}
      canUngroup={hasGroupedSelection(store, selection)}
      contextItemCount={contextItems.length}
      hasCollapsedGroups={actions.hasCollapsedGroups}
      hiddenCount={actions.hiddenCount}
      kindOptions={kindOptions}
      onAddToContext={addToChatContext}
      onAlign={arrange.align}
      onBackgroundChange={changeBackground}
      onClearBoard={() => {
        quick.clearBoard();
        bumpVersion();
      }}
      onCollapseSelection={actions.collapseSelection}
      onCompareView={() => setCompareOpen(true)}
      onCopyImageToClipboard={quick.copyImageToClipboard}
      onDistribute={arrange.distribute}
      onExpandAllGroups={actions.expandAllGroups}
      onExportImage={exportImage}
      onExportNodeList={exportNodeList}
      onExportTransparentPng={quick.exportTransparentPng}
      onFit={() => editor?.fitContent()}
      onHideSelection={actions.hideSelection}
      onGroup={actions.groupSelection}
      onPinChanged={(changed) => {
        if (changed) bumpVersion();
      }}
      onRestoreHidden={actions.restoreHidden}
      onSelectKind={(id) => {
        selectKind(id);
        bumpVersion();
      }}
      onSelectSession={(id) => {
        selectSession(id);
        bumpVersion();
      }}
      onSideBySide={arrange.sideBySide}
      onThemeModeChange={changeThemeMode}
      onToggleLock={actions.toggleLock}
      onToggleSearch={search.toggleSearch}
      onToggleSnap={toggleSnap}
      onTidy={arrange.tidy}
      onUngroupSelection={actions.ungroupSelection}
      onZoomReset={resetZoom}
      pinning={pinning}
      searchOpen={search.searchOpen}
      selectionAllLocked={actions.selectionAllLocked}
      selectionCount={selection.length}
      sessionOptions={sessionOptions}
      snap={preferences.snap}
      themeMode={preferences.themeMode}
    />
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col" data-board-host="true">
      {compareOpen && compareReady ? (
        <BoardCompareDialog items={compareItems} onOpenChange={setCompareOpen} open={compareOpen} />
      ) : null}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={containerRef} className="h-full w-full outline-none" />
        <BoardArtifactLayer
          containerRef={overlayRef}
          draggingIds={draggingIds}
          items={items}
          onCardPointerDown={onCardPointerDown}
          records={visibleArtifactRecords}
          selection={selection}
        />
        {/* 顶部居中：画布文档胶囊（官方 [folder][+][名称▾] 样式） */}
        <div className="absolute start-1/2 top-3 z-20 flex max-w-[calc(100%-5rem)] -translate-x-1/2 items-center gap-1.5">
          {canvasPicker}
        </div>
        {/* 左侧竖排（官方样式，垂直居中）：撤销 / 重做 / 副本 / 删除选中 */}
        <BoardActionRail
          canDelete={selection.length > 0}
          canDuplicate={selection.length > 0}
          canRedo={store.canRedo}
          canUndo={store.canUndo}
          onDelete={quick.deleteSelection}
          onDuplicate={quick.duplicateSelection}
          onRedo={() => {
            store.redo();
            bumpVersion();
          }}
          onUndo={() => {
            store.undo();
            bumpVersion();
          }}
        />
        {search.searchOpen ? (
          <div className="absolute start-1/2 top-3 z-20 -translate-x-1/2">
            <BoardSearchField
              currentIndex={search.matchIndex}
              matchCount={search.matches.length}
              onChange={search.changeQuery}
              onNext={search.nextMatch}
              query={search.query}
            />
          </div>
        ) : null}
        {editor === null ? null : (
          <BoardToolBar
            geoKind={editor.geoKind}
            menu={boardMenu}
            onGeoKindChange={(kind) => editor.setGeoKind(kind as never)}
            onImagePick={imageInsert.openImagePicker}
            onStyleChange={(patch) => editor?.setStyles(patch)}
            onToolChange={(next) => editor.setTool(next)}
            styles={editor.styles}
            theme={theme}
            tool={tool}
          />
        )}
        {editor === null || textEditingId === null ? null : (
          <BoardTextEditor editor={editor} onClose={closeTextEditor} shapeId={textEditingId} />
        )}
        {isEmptyBoard ? <BoardEmptyState /> : null}
        <button
          className="absolute bottom-4 start-3 z-20 rounded-full border border-border bg-surface-raised px-2 py-0.5 text-ui-xs tabular-nums text-foreground-subtle hover:text-foreground"
          data-board-zoom="true"
          title={label("canvas.zoomReset")}
          type="button"
          onClick={resetZoom}
        >
          {`${Math.round(zoom * 100)}%`}
        </button>
        <input
          accept="image/*"
          className="hidden"
          ref={imageInsert.imageInputRef}
          type="file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file !== undefined) imageInsert.insertImageFile(file);
            event.target.value = "";
          }}
        />
      </div>
      <span className="hidden" data-board-version={String(version)} />
    </div>
  );
}
