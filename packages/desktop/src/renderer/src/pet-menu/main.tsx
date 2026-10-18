import { createRoot } from "react-dom/client";
import { PetMenu } from "./PetMenu.js";

// 菜单页只渲染固定尺寸的菜单卡片；定位与关闭由主进程控制。
createRoot(document.getElementById("root")!).render(<PetMenu />);
