// 桌面启动器窗口入口：600px 胶囊 + 听写 + mini 态 + 内嵌截图。
import "@quin/ui/styles.css";
import "./launcher.css";
import { createRoot } from "react-dom/client";
import { applyPageTheme } from "../pageRuntime.js";
import { LauncherApp } from "./LauncherApp.js";

applyPageTheme();
createRoot(document.getElementById("root")!).render(<LauncherApp />);
