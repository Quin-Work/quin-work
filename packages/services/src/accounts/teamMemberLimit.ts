/**
 * 团队人数上限（PRD-Luan-Work.md FR-5.1「创建/命名/成员上限/删除与归档」，P0）。
 *
 * **取值 100，理由是三条可核对的约束，不是拍的**：
 *   ① 覆盖面：本仓库自己的 PRD 7.2 节把产品团队的规模定在 12–30 人（推荐 25 人），
 *      100 是它的三倍以上，装得下一个部门加外部协作者，不需要在这个版本就分页；
 *   ② 上界约束：`GET /api/teams/:teamId/members` **一次返回整个名册**（没有分页参数），
 *      客户端也是一行一个成员地铺开渲染（没有虚拟滚动）。100 是这个形状仍然成立的量级
 *      ——再往上就该先做分页，而不是先把上限抬高；
 *   ③ 与邀请的关系：邀请的 `maxUses` 上限是 1000（`MAX_INVITE_USES`），成员上限必须
 *      **低一个数量级**，否则一条邀请码就能把团队灌满，上限本身失去意义。
 *
 * **这是全局默认，不是 per-team 配置**——这是有意的范围裁剪：
 * 库里没有「团队设置」表，per-team 上限会连带需要新列 + 迁移 + 校验 + 界面，
 * 而 PRD 只要求「有上限」，没要求「可配」。将来要放开时，改动集中在
 * `teamRepo` 的 `Team.memberLimit` 取值处（它已经是逐团队返回的字段），
 * 客户端契约不用动——所以现在**不要**顺手加 per-team 字段。
 */

export const TEAM_MEMBER_LIMIT = 100;

/** 还能不能再加一个人。判据只有一处，两条加人的路径（直接加 / 兑换邀请）共用。 */
export function hasRoomForMember(memberCount: number): boolean {
  return memberCount < TEAM_MEMBER_LIMIT;
}

/**
 * 超限文案。**带上限与实际人数**：只回一句「团队已满」的话，管理员无法判断
 * 是自己记错了上限，还是团队里真的躺着 100 个人。
 */
export function teamMemberLimitReachedMessage(memberCount: number): string {
  return `Team member limit reached (${TEAM_MEMBER_LIMIT} members); this team already has ${memberCount}.`;
}
