import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { SettingsSearchId } from "@/settings-search/settingsSearchIndex.js";

/**
 * 当前定位目标。SettingsPage 是唯一定位目标的持有者：一次导航写入一个 id，
 * 对应设置行挂载后由 useSettingsSearchTarget 消费。
 */
export const SettingsSearchTargetContext = createContext<{ id: SettingsSearchId } | null>(null);

/**
 * 设置行的定位与高亮。
 *
 * 返回的 ref 必须挂在真实设置行上（SettingsRow 已内置）。命中时滚动到可视区中央并接管焦点；
 * 高亮约 2 秒后自动消失，但不清除导航目标与焦点——否则用户刚看清位置就会被抢走焦点。
 */
export function useSettingsSearchTarget(id: SettingsSearchId | undefined) {
  const target = useContext(SettingsSearchTargetContext);
  const ref = useRef<HTMLDivElement>(null);
  const [expiredTarget, setExpiredTarget] = useState<typeof target>(null);
  const matched = id !== undefined && target?.id === id;
  const highlighted = matched && expiredTarget !== target;
  useEffect(() => {
    if (!matched) return;
    // 分区可能异步挂载（依赖服务快照/灰度结果）；由真实设置行消费目标，
    // 避免定时滚动抢在控件出现之前滚到一个还不存在的节点。
    ref.current?.scrollIntoView({ block: "center", behavior: "instant" });
    ref.current?.focus({ preventScroll: true });
    // 导航目标会保留到下一次导航，直接用它控制底色会让高亮常驻。
    // 这里只让「本次提示」到期；按目标对象区分轮次，旧轮次的定时器不会清掉再次命中的高亮。
    const timer = window.setTimeout(() => setExpiredTarget(target), 2000);
    return () => window.clearTimeout(timer);
  }, [matched, target]);
  return { ref, highlighted };
}
