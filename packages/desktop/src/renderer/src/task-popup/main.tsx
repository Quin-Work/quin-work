// 气泡页与主应用共用同一套 Quin 主题变量（Vite 别名 @ → packages/ui/src）。
import "@/theme-tokens.css";
import { createRoot } from "react-dom/client";
import { TaskPopup } from "./TaskPopup.js";

// 气泡页只渲染任务卡片；窗口尺寸、定位与显隐由主进程控制。
createRoot(document.getElementById("root")!).render(<TaskPopup />);
