import { createRoot } from "react-dom/client";
import { PetStage } from "./PetStage.js";

// 桌宠页只渲染动画舞台；状态机与窗口交互均由 PetStage 内部接管。
createRoot(document.getElementById("root")!).render(<PetStage />);
