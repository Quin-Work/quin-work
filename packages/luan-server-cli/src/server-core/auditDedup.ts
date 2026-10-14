/**
 * 审计去重（同一类拒绝事件的最小间隔）。
 *
 * 为什么需要它：**配置错误会持续重试**。一个填错 token 的目录系统、一个 issuer 配错的 IdP，
 * 都是每分钟成百上千次失败；而审计文件是**长期留存、供人翻阅**的，不能被一个坏配置灌满。
 * 但"被拒绝过"这件事必须留一条——否则安全事件会从审计里彻底消失。
 *
 * 键的粒度是「来源 + 原因」：换一台机器在对、或者换了一种失败方式，都要单独看得见。
 * 只用于**拒绝类**事件；真正的变更事件一条都不能少（那才是审计的主体）。
 */

export interface AuditDeduper {
  /** `true` = 该记这一条；`false` = 窗口内已记过同类，跳过。 */
  shouldRecord(key: string): boolean;
}

export interface AuditDeduperOptions {
  readonly now?: (() => number) | undefined;
  readonly windowMs: number;
}

export function createAuditDeduper(options: AuditDeduperOptions): AuditDeduper {
  const now = options.now ?? Date.now;
  const lastAt = new Map<string, number>();
  return {
    shouldRecord(key) {
      const at = now();
      const previous = lastAt.get(key);
      if (previous !== undefined && at - previous < options.windowMs) return false;
      lastAt.set(key, at);
      return true;
    },
  };
}
