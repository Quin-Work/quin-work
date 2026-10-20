import { readFile } from "node:fs/promises";
import { clearAppData } from "../../../helpers/desktop-app.js";
import { prepareV4ConversationE2E } from "../../../helpers/v4-conversation.js";
import {
  AUTOMATIONS_CONTENT_SELECTOR,
  PLUS_GOAL_OPTION_ID,
  PLUS_WORKFLOW_OPTION_ID,
  SLASH_GOAL_OPTION_ID,
  SLASH_WORKFLOW_OPTION_ID,
  automationsPageTabTestId,
  closePlusMenu,
  closeSlashPanel,
  expectTestIdAbsentThroughout,
  hasTestIdInDom,
  openAutomationsPage,
  openGeneralSettings,
  openPlusMenu,
  openSlashPanelWithCatalogReady,
  readDynamicWorkflowGrayMockStatus,
  readPlusMenuAddOptionIds,
  setComposerDraft,
} from "../../../helpers/dynamic-workflow-gray.js";
import { TID_SETTINGS_DYNAMIC_WORKFLOW_MODE_TRIGGER } from "@quin/shared";

// DWG-08（disabled 档）：部署级 QUIN_DYNAMIC_WORKFLOW_MODE=disabled（kill switch），
// 三个入口必须同时消失——`+` 菜单的「工作流」、`/` 面板的 workflow、自动化页的「工作流」标签。
// 档位由 dynamic-workflow-config-mock-server.ts 按本文件名写入 worker 环境；
// 契约见 docs/dynamic-workflow/launch.md「The local override」与 DWG-08。
// E2E_DWF_GRAY：只读入口，不发送 prompt；空 provider fixture 是有意的合同。
describe("动态工作流灰度未命中（disabled）", () => {
  before(async () => {
    await prepareV4ConversationE2E();
  });
  afterEach(async () => {
    const capturePath = process.env.E2E_PROVIDER_CAPTURE_PATH?.trim();
    if (!capturePath) throw new Error("Missing provider capture evidence");
    expect(JSON.parse(await readFile(capturePath, "utf8")).records).toEqual([]);
  });
  after(async () => {
    await browser.electron.restoreAllMocks();
    await clearAppData();
  });

  it("DWG-08 关闭时 + 菜单、/ 面板与自动化页都没有工作流入口", async function () {
    this.timeout(180000);

    // 0) 部署级 kill switch 由 worker 环境写入，Host 的 offer 直接来自它。
    //    仍确认 case-local 网关是本轮配置源（其它消费者会请求 /client/configs）。
    const status = await readDynamicWorkflowGrayMockStatus();
    expect(status.scenario).toBe("disabled");
    expect(process.env.QUIN_DYNAMIC_WORKFLOW_MODE).toBe("disabled");

    // 1) `/` 面板：catalog 已送达（goal 在场）但 workflow 被整条剔除。
    const slashIds = await openSlashPanelWithCatalogReady();
    expect(slashIds).toContain(SLASH_GOAL_OPTION_ID);
    expect(slashIds).not.toContain(SLASH_WORKFLOW_OPTION_ID);
    await closeSlashPanel();

    // 2) `+` 菜单：目标仍在（正向对照），工作流不在。菜单打开瞬间快照 catalog，
    //    上一步的屏障保证这里读到的是已送达的目录。
    await setComposerDraft("");
    await openPlusMenu();
    const addIds = await readPlusMenuAddOptionIds();
    expect(addIds).toContain(PLUS_GOAL_OPTION_ID);
    expect(addIds).not.toContain(PLUS_WORKFLOW_OPTION_ID);
    await closePlusMenu();

    // 3) 自动化页：页面渲染了，但标题退回平铺 h1——两个标签按钮都不在场，
    //    并且在观察窗内不会迟到出现。
    await openAutomationsPage();
    expect(await $(AUTOMATIONS_CONTENT_SELECTOR).isDisplayed()).toBe(true);
    expect(await hasTestIdInDom(automationsPageTabTestId("workflow"))).toBe(false);
    expect(await hasTestIdInDom(automationsPageTabTestId("automation"))).toBe(false);
    await expectTestIdAbsentThroughout(automationsPageTabTestId("workflow"));

    // 4) DWG-23：服务端未提供时，设置 › 常规里没有动态工作流模式行，灰度对用户不可见。
    await openGeneralSettings();
    await expectTestIdAbsentThroughout(TID_SETTINGS_DYNAMIC_WORKFLOW_MODE_TRIGGER);
  });
});
