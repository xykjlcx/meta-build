#!/usr/bin/env bash
# meta-build Cloud Agent —— start 阶段（每次启动运行，幂等）
# 拉起 Docker daemon（fuse-overlayfs）并启动 PostgreSQL 16 + Redis 7 基础设施。
# 必须：可重复执行、不产生重复进程、就绪后返回。
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== [start] 1/3 确保 Docker daemon 运行（storage-driver=fuse-overlayfs）==="
if ! sudo docker info >/dev/null 2>&1; then
  echo "启动 dockerd ..."
  sudo nohup dockerd --storage-driver=fuse-overlayfs >/tmp/dockerd.log 2>&1 &
  # 等待 socket 就绪（最多 ~40s）
  for i in $(seq 1 40); do
    if sudo docker info >/dev/null 2>&1; then break; fi
    sleep 1
  done
  if ! sudo docker info >/dev/null 2>&1; then
    echo "dockerd 启动失败，日志：" >&2
    tail -n 30 /tmp/dockerd.log >&2 || true
    exit 1
  fi
else
  echo "Docker daemon 已在运行。"
fi

# 让非 root 用户可直接使用 docker（Testcontainers / compose 走默认 socket）。
sudo chmod 666 /var/run/docker.sock || true

echo "=== [start] 2/3 启动 PostgreSQL + Redis（docker compose）==="
docker compose -f "$ROOT_DIR/docker-compose.yml" up -d

echo "=== [start] 3/3 等待数据库/缓存健康 ==="
for i in $(seq 1 30); do
  pg=$(docker inspect --format '{{.State.Health.Status}}' mb-postgres 2>/dev/null || echo starting)
  rd=$(docker inspect --format '{{.State.Health.Status}}' mb-redis 2>/dev/null || echo starting)
  if [ "$pg" = "healthy" ] && [ "$rd" = "healthy" ]; then
    echo "PostgreSQL(15432) + Redis(16379) 均已 healthy。"
    break
  fi
  sleep 2
done
docker compose -f "$ROOT_DIR/docker-compose.yml" ps

echo "=== [start] 完成 ==="
