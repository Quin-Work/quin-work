// 文本（token 计费）的成本列入 model_usage（PRD-Quin-Work.md FR-10.2 / 10.3）。
//
// 与 0023 的媒体成本同一套口径，理由也一样：
//
// 1. **缺省 = 未知，不是 0**：没配价格或没算过时写 null；写 0 会让报表把"没算过"
//    读成"免费"，两者对用户的意义完全相反（PRD FR-10.10 明写要区分）。
// 2. **按输入/输出/缓存分列**：缓存读写与普通输入的价格不同（差一个数量级很常见），
//    合成一列"总成本"之后就再也拆不出"缓存到底省了多少"。
// 3. **保留 `raw_usage_json` 以便重算**：价格表会被用户改，改完要能按同一份原始用量
//    重算历史成本（FR-10.4）；这也是这一刀不动既有 token 列的原因。
export const MODEL_USAGE_COST_MIGRATION_SQL = `
      alter table model_usage add column cost_input real;
      alter table model_usage add column cost_output real;
      alter table model_usage add column cost_cache_read real;
      alter table model_usage add column cost_cache_write real;
      alter table model_usage add column cost_total real;
      alter table model_usage add column currency text;
`;
