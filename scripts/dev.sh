#!/usr/bin/env bash
# 本地快速启动：compose 拉起 PG/Redis，再启动 mb-admin fat jar（dev profile）。
# 正式交付入口仍是 server/scripts/verify-and-run-admin.sh（完整 verify 后再启动）。
# 前端请另开终端：cd client && pnpm dev
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
COMPOSE_FILE="$ROOT_DIR/docker-compose.yml"
JAR="$ROOT_DIR/server/mb-admin/target/mb-admin-0.1.0-SNAPSHOT.jar"

echo "=== meta-build dev startup ==="

if ! command -v docker >/dev/null 2>&1; then
  echo "未找到 docker，请先安装 Docker / docker-compose-v2" >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon 未运行，请先启动 Docker" >&2
  exit 1
fi

if ! docker compose -f "$COMPOSE_FILE" ps --status running 2>/dev/null | grep -q postgres; then
  echo "⚠ PostgreSQL 未运行，正在启动 Docker 服务（只含 PG + Redis）..."
  docker compose -f "$COMPOSE_FILE" up -d
fi

echo "等待 PostgreSQL / Redis 健康检查..."
for i in $(seq 1 30); do
  pg="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' mb-postgres 2>/dev/null || echo missing)"
  rd="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' mb-redis 2>/dev/null || echo missing)"
  if [[ "${pg}" == "healthy" && "${rd}" == "healthy" ]]; then
    echo "基础设施就绪：postgres=${pg} redis=${rd}"
    break
  fi
  if [[ "${i}" -eq 30 ]]; then
    echo "基础设施未就绪：postgres=${pg} redis=${rd}" >&2
    exit 1
  fi
  sleep 2
done

resolve_java_home() {
  if [[ -n "${JAVA_HOME:-}" && -x "${JAVA_HOME}/bin/java" ]]; then
    printf '%s\n' "${JAVA_HOME}"
    return 0
  fi
  if [[ -x /usr/lib/jvm/java-21-openjdk-amd64/bin/java ]]; then
    printf '%s\n' "/usr/lib/jvm/java-21-openjdk-amd64"
    return 0
  fi
  if [[ -d "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home" ]]; then
    printf '%s\n' "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
    return 0
  fi
  return 1
}

JAVA_HOME="$(resolve_java_home || true)"
if [[ -z "${JAVA_HOME:-}" ]]; then
  echo "未找到 JDK 21，请先设置 JAVA_HOME 或安装 openjdk-21" >&2
  exit 1
fi
export JAVA_HOME

if [[ ! -f "${JAR}" ]]; then
  echo "未找到 ${JAR}，正在 package（跳过测试，快速本地启动）..."
  (cd "$ROOT_DIR/server" && ./mvnw -pl mb-admin -am package -DskipTests)
fi

echo "启动 Spring Boot 应用（默认 profile=dev）..."
exec "${JAVA_HOME}/bin/java" -jar "${JAR}"
