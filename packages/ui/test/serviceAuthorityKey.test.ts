import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ISkillsService, ISubagentsService } from "@quin/services";
import type { AgentSummary, SkillSummary, SkillsListResult } from "@quin/shared";
import { getServiceAuthorityId } from "@/store/serviceAuthorityKey.js";
import { getSubagentsContextKey, useSubagentsContextStore } from "@/store/subagentsContextStore.js";
import { useSkillStore } from "@/store/skillStore.js";

function createAgent(name: string): AgentSummary {
  return {
    id: `agent:${name}`,
    name,
    description: name,
    systemPrompt: name,
    path: `/tmp/agents/${name}.md`,
    scope: "workspace",
    source: "workspace",
    enabled: true,
  };
}

function createSubagentsService(name: string): ISubagentsService {
  return {
    list: vi.fn(async () => ({
      agents: [createAgent(name)],
      userAgents: [createAgent(name)],
      pluginAgents: [],
      capability: { userScopeAvailable: true },
      diagnostics: [],
    })),
    getPrimaryUserAgentsDirectory: vi.fn(async () => ({ path: "/tmp/agents" })),
    createAgent: vi.fn(async () => ({ agent: createAgent(name) })),
    updateAgent: vi.fn(async () => ({ agent: createAgent(name) })),
    deleteAgent: vi.fn(async () => {}),
    setEnabled: vi.fn(async () => {}),
  };
}

function createSkill(name: string): SkillSummary {
  return {
    id: `user:${name}`,
    name,
    description: `${name} description`,
    body: "",
    path: `/root/.quin/skills/${name}/SKILL.md`,
    scope: "user",
    enabled: true,
  };
}

function createSkillsService(name: string): ISkillsService {
  const result: SkillsListResult = {
    skills: [createSkill(name)],
    capability: { userScopeAvailable: true },
    diagnostics: [],
  };
  return {
    list: vi.fn(async () => result),
    setEnabled: vi.fn(async () => undefined),
    buildPromptContext: vi.fn(async () => ({ prompt: "", activatedSkillNames: [] })),
    copyToCommon: vi.fn(async () => ({ newPath: "" })),
    removeFromCommon: vi.fn(async () => undefined),
    deleteSkill: vi.fn(async () => undefined),
  };
}

/**
 * 跨 RPC authority 复用缺陷（交接 §7.7.2）：同路径/identity 可以同时存在于 Controller
 * 与多个 Source。只按路径分桶会让 in-flight Promise 与已加载投影跨 RPC authority 复用，
 * 于是「远端设备的子智能体/技能」与「同路径本机项目」互相覆盖。
 */
describe("serviceAuthorityKey 分桶", () => {
  beforeEach(() => {
    useSubagentsContextStore.setState({ contexts: {} });
    useSkillStore.setState({
      workspacePath: null,
      workspaceIdentity: null,
      loadedWorkspacePath: null,
      loadedWorkspaceIdentity: null,
      loadedProvider: null,
      skills: [],
      capability: null,
      loading: false,
      error: null,
    });
  });

  it("同一个服务实例的 authority 稳定，不同实例互不相同", () => {
    const first = {};
    const second = {};
    expect(getServiceAuthorityId(first)).toBe(getServiceAuthorityId(first));
    expect(getServiceAuthorityId(second)).not.toBe(getServiceAuthorityId(first));
  });

  it("同一路径 + 同一 identity 的两个服务实例落到不同子智能体桶", async () => {
    const workspacePath = "/workspace/shared-path";
    const identity = "ssh://host/workspace/shared-path";
    const localService = createSubagentsService("local-agent");
    const remoteService = createSubagentsService("remote-agent");

    await useSubagentsContextStore
      .getState()
      .initialize(workspacePath, "glm", localService, identity);
    await useSubagentsContextStore
      .getState()
      .initialize(workspacePath, "glm", remoteService, identity);

    const localKey = getSubagentsContextKey(workspacePath, "glm", identity, localService);
    const remoteKey = getSubagentsContextKey(workspacePath, "glm", identity, remoteService);
    expect(localKey).not.toBe(remoteKey);
    expect(useSubagentsContextStore.getState().contexts[localKey]?.agents[0]?.name).toBe(
      "local-agent",
    );
    expect(useSubagentsContextStore.getState().contexts[remoteKey]?.agents[0]?.name).toBe(
      "remote-agent",
    );
    // 两个 authority 各自发起了一次 list，没有复用对方的 in-flight Promise。
    expect(localService.list).toHaveBeenCalledTimes(1);
    expect(remoteService.list).toHaveBeenCalledTimes(1);
  });

  it("并发初始化两个 authority 时互不覆盖", async () => {
    const workspacePath = "/workspace/shared-path";
    const identity = "ssh://host/workspace/shared-path";
    const localService = createSubagentsService("local-agent");
    const remoteService = createSubagentsService("remote-agent");

    await Promise.all([
      useSubagentsContextStore
        .getState()
        .initialize(workspacePath, "glm", localService, identity),
      useSubagentsContextStore
        .getState()
        .initialize(workspacePath, "glm", remoteService, identity),
    ]);

    expect(localService.list).toHaveBeenCalledTimes(1);
    expect(remoteService.list).toHaveBeenCalledTimes(1);
    const contexts = useSubagentsContextStore.getState().contexts;
    expect(Object.keys(contexts)).toHaveLength(2);
  });

  it("技能 store 换 authority 后不复用上一台设备的缓存列表", async () => {
    const workspacePath = "/workspace/shared-path";
    const identity = "ssh://host/workspace/shared-path";
    const localService = createSkillsService("local-skill");
    const remoteService = createSkillsService("remote-skill");

    await useSkillStore.getState().initialize(workspacePath, "glm", localService, identity);
    expect(useSkillStore.getState().skills[0]?.name).toBe("local-skill");

    await useSkillStore.getState().initialize(workspacePath, "glm", remoteService, identity);
    expect(useSkillStore.getState().skills[0]?.name).toBe("remote-skill");
    // 换 authority 时必须重新取数，而不是把旧 authority 的列表当缓存复用。
    expect(localService.list).toHaveBeenCalledTimes(1);
    expect(remoteService.list).toHaveBeenCalledTimes(1);
  });

  it("技能 refresh 切到新 authority 时清空旧投影再加载", async () => {
    const workspacePath = "/workspace/shared-path";
    const identity = "ssh://host/workspace/shared-path";
    const localService = createSkillsService("local-skill");
    const remoteService = createSkillsService("remote-skill");

    await useSkillStore.getState().initialize(workspacePath, "glm", localService, identity);
    await useSkillStore.getState().refresh(remoteService, identity);

    expect(remoteService.list).toHaveBeenCalledTimes(1);
    expect(useSkillStore.getState().skills[0]?.name).toBe("remote-skill");
    expect(useSkillStore.getState().loadedProvider).toBe("glm");
  });
});
