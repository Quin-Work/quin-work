import { pinyin } from "pinyin-pro";

/**
 * 归一化搜索文本：NFKC 折叠全角与兼容字符，转小写，再去掉所有空白。
 * 去掉空白是为了让「界面 字号」这类带空格的标题既能按原样、也能按连写命中。
 */
function normalizeSearchText(text: string): string {
  return text.normalize("NFKC").toLocaleLowerCase().replace(/\s+/gu, "");
}

/**
 * 为一个条目生成可匹配的键集合。
 *
 * 中文标题额外生成两份拼音键：全拼（jie mian zi hao → jiemianzihao）与首字母（jmzh），
 * 这样用户不必切换输入法也能用「jmzh」定位到「界面字号」。
 */
export function settingsNavigationSearchKeys(labels: readonly string[]): readonly string[] {
  return labels.flatMap((label) => {
    const keys = [normalizeSearchText(label)];
    if (/\p{Script=Han}/u.test(label)) {
      const syllables = pinyin(label, { toneType: "none", type: "array" });
      keys.push(
        normalizeSearchText(syllables.join("")),
        normalizeSearchText(syllables.map((part) => part[0] ?? "").join("")),
      );
    }
    return keys;
  });
}

/**
 * 子序列匹配：查询词只需按键集合中某个键的顺序逐字出现，不要求连续。
 * 空查询恒为命中（调用方据此展示全部条目）。
 */
export function matchesSettingsNavigation(query: string, keys: readonly string[]): boolean {
  const keyword = normalizeSearchText(query);
  if (!keyword) return true;
  return keys.some((key) => {
    let offset = 0;
    for (const character of keyword) {
      const index = key.indexOf(character, offset);
      if (index < 0) return false;
      offset = index + character.length;
    }
    return true;
  });
}
