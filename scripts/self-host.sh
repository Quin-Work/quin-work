#!/usr/bin/env bash
#
# Quin Work 一键自托管（PRD-Quin-Work.md FR-4.11）。
#
#   ./scripts/self-host.sh              # 构建并启动，等到健康后打印访问方式
#   ./scripts/self-host.sh --port 9000  # 换宿主端口
#   ./scripts/self-host.sh --data-dir /srv/quin-data   # 数据落到可见目录，便于备份
#   ./scripts/self-host.sh --logs       # 跟踪日志
#   ./scripts/self-host.sh --down       # 停止（保留数据）
#
# 凭据不在这里生成：服务端首次以非回环地址启动时会自己生成一份（FR-4.1），
# 明文只落一次盘并留在数据目录里。本脚本只**打印它的路径**，绝不把凭据写进日志或终端。
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
env_file="$root/.env.self-host"
compose=(docker compose --env-file "$env_file" -f "$root/docker-compose.yml")

port=""
data_dir=""
share_base_url=""
action="up"
for arg in "$@"; do
  case "$arg" in
    --port=*) port="${arg#*=}" ;;
    --data-dir=*) data_dir="${arg#*=}" ;;
    --share-base-url=*) share_base_url="${arg#*=}" ;;
    --logs|--down|--up) action="${arg#--}" ;;
    -h|--help)
      sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "未知参数：$arg（用 --help 看用法）" >&2
      exit 2
      ;;
  esac
done
# 允许 `--port 9000` 这种空格写法（上一条只处理了 `--port=9000`）。
while [[ $# -gt 0 ]]; do
  case "$1" in
    --port|--data-dir|--share-base-url)
      case "$1" in
        --port) port="$2" ;;
        --data-dir) data_dir="$2" ;;
        --share-base-url) share_base_url="$2" ;;
      esac
      shift 2
      ;;
    *) shift ;;
  esac
done

command -v docker >/dev/null 2>&1 || {
  echo "未找到 docker。先装 Docker Engine 或 Docker Desktop：https://docs.docker.com/engine/install/" >&2
  exit 1
}
docker compose version >/dev/null 2>&1 || {
  echo "未找到 docker compose（v2）。本脚本用的是 compose v2 语法（无连字符）。" >&2
  exit 1
}

# .env.self-host 只放部署参数；凭据**不进**这个文件（它由服务端自己管理）。
if [[ ! -f "$env_file" ]]; then
  {
    echo "# Quin Work 自托管参数（由 scripts/self-host.sh 生成，可按需手改）"
    echo "QUIN_HTTP_PORT=${port:-8787}"
    [[ -n "$data_dir" ]] && echo "QUIN_DATA_DIR=$data_dir"
    [[ -n "$share_base_url" ]] && echo "QUIN_SHARE_BASE_URL=$share_base_url"
  } >"$env_file"
  chmod 600 "$env_file"
elif [[ -n "$port" || -n "$data_dir" || -n "$share_base_url" ]]; then
  # 命令行显式给了参数就覆盖既有条目，而不是悄悄忽略。
  [[ -n "$port" ]] && sed -i.bak -e "/^QUIN_HTTP_PORT=/d" -e "\$a\\
QUIN_HTTP_PORT=$port" "$env_file" && rm -f "$env_file.bak"
  [[ -n "$share_base_url" ]] && sed -i.bak -e "/^QUIN_SHARE_BASE_URL=/d" -e "\$a\\
QUIN_SHARE_BASE_URL=$share_base_url" "$env_file" && rm -f "$env_file.bak"
  [[ -n "$data_dir" ]] && sed -i.bak -e "/^QUIN_DATA_DIR=/d" -e "\$a\\
QUIN_DATA_DIR=$data_dir" "$env_file" && rm -f "$env_file.bak"
fi

case "$action" in
  down)
    "${compose[@]}" down
    echo "已停止。数据仍保留在数据目录里（QUIN_DATA_DIR）或命名卷 quin-data 中。"
    exit 0
    ;;
  logs)
    exec "${compose[@]}" logs -f --tail 200 server
    ;;
esac

# 首次会构建镜像（自包含的两个 JS 文件，见 Dockerfile）；后续是秒级启动。
"${compose[@]}" up -d --build

http_port=$(grep -E '^QUIN_HTTP_PORT=' "$env_file" | tail -1 | cut -d= -f2)
http_port="${http_port:-8787}"
container_id=$("${compose[@]}" ps -q server)

printf '等待服务健康'
ready=""
for _ in $(seq 1 60); do
  status=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$container_id" 2>/dev/null || echo none)
  case "$status" in
    healthy)
      ready="yes"
      printf ' 就绪\n'
      break
      ;;
    unhealthy)
      printf ' 不健康\n'
      echo "健康检查失败，最近日志：" >&2
      "${compose[@]}" logs --tail 60 server >&2
      exit 1
      ;;
    *)
      printf '.'
      sleep 2
      ;;
  esac
done
if [[ -z "$ready" ]]; then
  printf ' 超时\n'
  echo "等待健康超时（120s）。最近日志：" >&2
  "${compose[@]}" logs --tail 60 server >&2
  exit 1
fi

# 数据目录：默认命名卷，设了 QUIN_DATA_DIR 就是绑定挂载——取凭据的路径两者不同。
if grep -qE '^QUIN_DATA_DIR=' "$env_file"; then
  data_path=$(grep -E '^QUIN_DATA_DIR=' "$env_file" | tail -1 | cut -d= -f2)
  credential_path="$data_path/.quin/v2/server-admin-token.txt"
  backup_hint="备份：直接打包 $data_path"
else
  credential_path="<数据卷 quin-data>/.quin/v2/server-admin-token.txt"
  backup_hint="查看卷位置：docker volume inspect quin-data"
fi

cat <<EOF

Quin Work 已启动。

  服务地址    http://127.0.0.1:${http_port}
  健康探针    http://127.0.0.1:${http_port}/healthz
  服务器凭据  ${credential_path}
  ${backup_hint}

取凭据（只打印路径，凭据本身不落终端）：

  docker compose --env-file .env.self-host exec server cat /data/.quin/v2/server-admin-token.txt

拿到后以 http://127.0.0.1:${http_port}/api/server-info?token=<凭据> 访问一次即可换成 cookie；
之后按需删除数据目录里的明文凭据文件（库里只保留 sha256，或执行
\`docker compose exec server node /app/dist/server-cli.js rotate-credential\` 轮换）。

分享链接默认指向容器内主机名。部署在域名/反代之后时：

  ./scripts/self-host.sh --share-base-url=https://your.domain

EOF
