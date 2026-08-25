#!/usr/bin/env bash
# meta-build Cloud Agent —— install 阶段（幂等）
# 在仓库检出后运行一次：安装系统依赖 + 预热前后端依赖缓存。
# 说明：本阶段不启动任何守护进程/服务（那属于 start 阶段），也不跑集成测试
#（Testcontainers 需要 Docker daemon，daemon 在 start 阶段才拉起）。
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== [install] 1/4 安装 Docker 引擎 + fuse-overlayfs（嵌套容器存储驱动）==="
# 后端 docker-compose（PG/Redis）与 Maven Testcontainers 都依赖 Docker。
# Cloud Agent VM 为嵌套容器环境，overlay2 无法挂载，需 fuse-overlayfs 驱动。
if ! command -v dockerd >/dev/null 2>&1; then
  sudo DEBIAN_FRONTEND=noninteractive apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends \
    docker.io docker-compose-v2 fuse-overlayfs
else
  echo "Docker 已安装，跳过。"
fi
docker --version

echo "=== [install] 2/4 启用 corepack（锁定 pnpm 版本，见 client/package.json packageManager）==="
corepack enable || sudo corepack enable || true

echo "=== [install] 3/4 安装前端依赖 + 生成 api-sdk ==="
# pnpm store + node_modules 预热；api-sdk 从已提交的 server/api-contract/openapi-v1.json 生成。
( cd client && corepack pnpm install --frozen-lockfile && corepack pnpm generate:api-sdk )

echo "=== [install] 4/4 预热后端 Maven 依赖并构建（跳过测试，测试在有 Docker 时另跑）==="
# 编译使用已提交的 jOOQ 生成代码（server/mb-schema/src/main/jooq-generated），无需数据库。
# install 到本地仓库可消除后续 -pl 单模块运行时的 reactor 依赖缺失问题。
( cd server && ./mvnw -q -B -DskipTests install )

echo "=== [install] 完成 ==="
