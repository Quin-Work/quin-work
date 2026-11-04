// 菜单页与主应用共用同一套 Quin 主题变量（Vite 别名 @ → packages/ui/src）。
import "@/theme-tokens.css";
import { createRoot } from "react-dom/client";
import { PetMenu } from "./PetMenu.js";

// 菜单页只渲染固定宽度的菜单卡片；窗口生命周期、定位与显隐由主进程控制。
createRoot(document.getElementById("root")!).render(<PetMenu />);
