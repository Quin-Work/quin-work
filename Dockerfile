# syntax=docker/dockerfile:1
#
# Luan Work 自托管服务镜像（PRD-Luan-Work.md FR-4.11）。
#
# 两段式，边界很清楚：
#   build  段：完整仓库 + pnpm 安装 + 只构建 `@luan/server-cli`（产物已自包含，见该包
#             tsup.config.ts 的 `noExternal`：纯 JS 依赖全部内联，只留原生绑定为 external）。
#   runtime 段：Node + **两个 JS 文件**，没有任何 node_modules。镜像小、攻击面小、升级就是换文件。
#
# 为什么不用 `pnpm deploy`：pnpm 10 起默认拒绝从非 injected workspace 部署（要求 --legacy），
# 而 --legacy 产出的目录仍是一棵依赖树；自包含打包把这件事变成「复制两个文件」，也更容易核对
# （镜像里到底有什么，`docker run --rm <image> ls /app/dist` 一眼就能看完）。

FROM node:24-bookworm-slim AS build
ENV COREPACK_ENABLE_STRICT=0 \
    # 根 package.json 的 prepare 是 husky；构建上下文中没有 .git，HUSKY=0 让 install 不去动它。
    HUSKY=0 \
    PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

# 依赖层用 BuildKit 缓存挂载：即使源码变化导致该层重建，也不必重新下载整个 store。
COPY . .
RUN --mount=type=cache,id=luan-pnpm-store,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile
RUN pnpm --filter @luan/server-cli build

FROM node:24-bookworm-slim AS runtime
LABEL org.opencontainers.image.title="Luan Work Server" \
      org.opencontainers.image.description="Self-hosted Luan Work server (Core + sharing + REST/WS API)" \
      org.opencontainers.image.url="https://www.luanwork.com" \
      org.opencontainers.image.source="https://www.luanwork.com" \
      org.opencontainers.image.licenses="Apache-2.0"

# 容器里的默认契约：固定端口 + 非回环监听 + 不注册 OS 服务。
#   - 端口必须固定，否则宿主映射指向一个随机端口（`LUAN_SERVER_PORT`，见 server-core/core.ts）；
#   - 非回环监听会**强制**生成服务器凭据（FR-4.1），首次启动后从 /data 里取一次；
#   - 容器内没有 systemd，注册服务必然失败，显式关掉（服务注册属于裸机/VM 部署形态）。
ENV NODE_ENV=production \
    LUAN_DATA_BASE_DIR=/data \
    LUAN_SERVER_HOST=0.0.0.0 \
    LUAN_SERVER_PORT=8787 \
    LUAN_SERVER_SKIP_SERVICE_REGISTRATION=1

WORKDIR /app
COPY --from=build /repo/packages/luan-server-cli/dist/server-cli.js \
                 /repo/packages/luan-server-cli/dist/server-core.js \
                 /app/dist/
# 数据目录必须是 node 用户可写：命名卷首次创建时会继承镜像里该路径的属主。
RUN mkdir -p /data && chown -R node:node /app /data
USER node
VOLUME ["/data"]
EXPOSE 8787

# 探针走 /healthz（匿名，不泄露版本）。用 node 自带 fetch，省掉在镜像里装 curl。
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.LUAN_SERVER_PORT||'8787')+'/healthz').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["node", "/app/dist/server-cli.js"]
CMD ["serve"]
