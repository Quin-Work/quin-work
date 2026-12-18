declare module "*.css";
declare module "*.mp3";
declare module "*.wav";
declare module "*.png";
declare module "*.svg";
declare module "*.webp";

// Vite 的 `?url` 资源导入（如 pdf.js worker），返回打包后的资源 URL 字符串。
declare module "*?url" {
  const src: string;
  export default src;
}

// Vite 的 `?inline` 资源导入：强制内联成 data URI，不走网络请求。
declare module "*?inline" {
  const src: string;
  export default src;
}
