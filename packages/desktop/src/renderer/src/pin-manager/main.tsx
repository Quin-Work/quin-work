// 贴图管理窗口：列出当前打开的贴图，支持多选、批量复制/保存/关闭与拖拽排序。
import "@quin/ui/styles.css";
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { ScreenshotPinManagerItem } from "@quin/shared";
import { Button, Checkbox } from "@quin/ui";
import { applyPageTheme, createPageTranslator } from "../pageRuntime.js";

function PinManagerApp() {
  const t = useMemo(() => createPageTranslator(), []);
  const [items, setItems] = useState<ScreenshotPinManagerItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    applyPageTheme();
    let cancelled = false;
    const load = () => {
      void window.pinManagerAPI
        .list()
        .then((list) => {
          if (cancelled) return;
          setItems(list);
          setSelected((current) => {
            const alive = new Set(list.map((item) => item.id));
            const next = new Set<string>();
            for (const id of current) if (alive.has(id)) next.add(id);
            return next;
          });
        })
        .catch(() => undefined);
    };
    load();
    const timer = setInterval(load, 700);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allSelected = items.length > 0 && selected.size === items.length;
  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(items.map((item) => item.id)));
  };
  const act = async (action: "copy" | "save" | "close", ids?: string[]) => {
    const target = ids ?? [...selected];
    if (target.length === 0) return;
    const result = await window.pinManagerAPI.act({ action, ids: target });
    if (!result.ok) {
      setMessage(result.error || "");
      return;
    }
    if (action === "save") {
      setMessage(
        t("pinManager.savedCount", { count: String(result.savedPaths?.length ?? target.length) }),
      );
    } else if (action === "close") {
      setSelected(new Set());
    } else if (action === "copy") {
      setMessage(t("pinManager.copiedCount", { count: String(target.length) }));
    }
  };
  const reorder = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const ids = items.map((item) => item.id);
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, fromId);
    setItems(
      ids
        .map((id) => items.find((item) => item.id === id))
        .filter(Boolean) as ScreenshotPinManagerItem[],
    );
    await window.pinManagerAPI.act({ action: "reorder", order: ids });
  };

  return (
    <div className="flex h-full w-full flex-col gap-2 bg-background p-3 text-foreground">
      <div className="flex items-center justify-between gap-2">
        <div className="text-ui-base font-semibold">{t("pinManager.title")}</div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={toggleAll}>
            {allSelected ? t("pinManager.selectNone") : t("pinManager.selectAll")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => void act("copy")}
          >
            {t("pinManager.copySelected")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => void act("save")}
          >
            {t("pinManager.saveSelected")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => void act("close")}
          >
            {t("pinManager.closeSelected")}
          </Button>
        </div>
      </div>
      {message ? <div className="text-ui-xs text-foreground-subtle">{message}</div> : null}
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-ui-sm text-foreground-subtle">
            {t("pinManager.empty")}
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragId(item.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragId) void reorder(dragId, item.id);
                setDragId(null);
              }}
              className="flex cursor-grab items-center gap-2 rounded-lg border border-border bg-card p-1.5 text-card-foreground"
            >
              <Checkbox
                checked={selected.has(item.id)}
                aria-label={`select-${item.id}`}
                onCheckedChange={() => toggle(item.id)}
              />
              {item.thumbnailDataUrl ? (
                <img
                  src={item.thumbnailDataUrl}
                  alt=""
                  className="h-12 w-16 shrink-0 rounded-md border border-border object-cover"
                />
              ) : (
                <div className="h-12 w-16 shrink-0 rounded-md bg-muted" />
              )}
              <div className="flex min-w-0 flex-1 flex-col text-ui-xs">
                <span className="truncate font-medium">{item.id}</span>
                <span className="text-foreground-subtle tabular-nums">
                  {item.width} × {item.height} · {Math.round(item.scale * 100)}% ·{" "}
                  {Math.round(item.opacity * 100)}%
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => void act("close", [item.id])}>
                {t("pinManager.closeOne")}
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PinManagerApp />);
