/**
 * prismjs 的语言组件是副作用脚本，没有逐文件的类型声明。
 * 这里统一声明为可导入的副作用模块，供资料库代码块按需注册语言。
 */
declare module "prismjs/components/*";

/** prismjs 核心只作为副作用导入，用来在组件之前创建全局 Prism 实例。 */
declare module "prismjs" {
  const Prism: { languages: Record<string, unknown> };
  export default Prism;
}
