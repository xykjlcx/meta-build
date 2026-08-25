# Meta-Build（元构）

AI 时代的可定制全栈技术底座。架构契约见 [AGENTS.md](./AGENTS.md)，细节见 `docs/specs/`。

## 怎么启动

`docker-compose.yml` **只启动 PostgreSQL + Redis**，不包含后端和前端。完整本地栈是三步：

```bash
# 1) 基础设施（默认 PG 15432 / Redis 16379）
docker compose up -d

# 2) 后端（dev profile，连上面的端口）
# 快速本地：
./scripts/dev.sh
# 或正式入口（先完整 verify 再启动 fat jar）：
# cd server && ./scripts/verify-and-run-admin.sh

# 3) 前端（另一个终端；开发态默认走 MSW mock）
cd client
pnpm install
pnpm dev
```

不要把根目录 `.env.example` 复制成 `.env` 再改端口。compose 默认端口必须和 `application.yml` 一致（15432 / 16379）。

## URL / 端口

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端 web-admin | http://localhost:5173 | Vite。`/` 会跳到 `/dashboard`，未登录则到 `/auth/login` |
| 后端 API | http://localhost:8080 | Spring Boot `mb-admin` |
| 健康检查 | http://localhost:8080/actuator/health | 期望 `{"status":"UP"}` |
| OpenAPI | http://localhost:8080/api-docs | dev 开启 |
| Swagger UI | http://localhost:8080/swagger-ui.html | dev 开启 |
| PostgreSQL | localhost:15432 | 库/用户/密码均为 `metabuild` |
| Redis | localhost:16379 | 无密码 |

Cloud Agent / 远程预览时，前端需要绑到 `0.0.0.0`：

```bash
cd client/apps/web-admin && pnpm exec vite --host 0.0.0.0 --port 5173
```

## 默认登录

| 场景 | 账号 | 密码 | 来源 |
|------|------|------|------|
| 前端开发（MSW） | `admin` | `admin123` | Playwright e2e / mock handler。MSW 对大多数用户名都会放行，`error` / `locked` 是特殊用例 |
| 后端种子用户 | `admin` | **仓库未文档化明文** | Flyway `V20260604_001__init_data.sql` 只写入 bcrypt hash，且 `must_change_password=true` |

开发态前端默认启用 MSW（`main.tsx` 的 `enableMocking()`），浏览器里的登录会打到 mock，不会打到 8080。要联真后端：用 curl / Swagger 访问 `http://localhost:8080/api/v1/auth/login`，或关闭 MSW 后再走页面。

## 环境变量

本地 **dev profile 不需要自造密钥**。`application-dev.yml` 已给出 JWT 开发默认值 `metabuild-dev-jwt-secret-key-2026`，数据库/Redis 走 compose 默认值。

### 根目录 / Docker Compose（`.env.example`）

| 变量 | 默认 | 必填 | 说明 |
|------|------|------|------|
| `POSTGRES_DB` | `metabuild` | 否 | 与后端默认库名一致 |
| `POSTGRES_USER` | `metabuild` | 否 | |
| `POSTGRES_PASSWORD` | `metabuild` | 否 | 仅本地默认，不是生产密钥 |
| `POSTGRES_PORT` | `15432` | 否 | 必须与 `SPRING_DATASOURCE_URL` 一致 |
| `REDIS_PORT` | `16379` | 否 | 必须与 `MB_REDIS_PORT` 一致 |

### 后端 `application.yml`（dev 都有默认值）

| 变量 | 默认 | 何时需要 |
|------|------|----------|
| `SPRING_PROFILES_ACTIVE` | `dev` | 生产必须改 `prod` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:15432/metabuild` | 非本地才改 |
| `SPRING_DATASOURCE_USERNAME` | `metabuild` | |
| `SPRING_DATASOURCE_PASSWORD` | `metabuild` | |
| `MB_REDIS_HOST` | `localhost` | 注意：specs 有时写成 `SPRING_DATA_REDIS_*`，当前代码读的是 `MB_REDIS_*` |
| `MB_REDIS_PORT` | `16379` | |
| `MB_REDIS_PASSWORD` | 空 | 本地 Redis 无密码 |
| `MB_SA_TOKEN_JWT_SECRET` | **base yml 无默认**；dev yml 覆盖 | 不用 `dev` profile 时必须设置 |
| `SERVER_PORT` | `8080` | |
| `MB_APP_BASE_URL` | `http://localhost:5173` | 邮件/链接回跳 |
| `MB_MAIL_HOST` / `MB_MAIL_PORT` / `MB_MAIL_USERNAME` / `MB_MAIL_PASSWORD` | 空 / 587 / 空 / 空 | 不配则邮件渠道跳过 |
| `MB_WECHAT_MP_APP_ID` / `MB_WECHAT_MP_APP_SECRET` / `MB_WECHAT_MP_TEMPLATE_NOTICE` | 空 | 微信渠道可选 |
| `MB_WECHAT_MINI_APP_ID` / `MB_WECHAT_MINI_APP_SECRET` / `MB_WECHAT_MINI_TEMPLATE_NOTICE` | 空 | |
| `MB_FILE_STORAGE_PATH` | `/var/lib/meta-build/files` | 上传文件目录 |
| `MB_FILE_MAX_SIZE` | `10` | MB |
| `MB_SSE_MAX_CONNECTIONS` | `5000` | |
| `MB_SSE_EMITTER_TIMEOUT_MS` | `1800000` | |
| `MB_JOOQ_SLOW_QUERY_THRESHOLD_MS` | `500` | |
| `MB_ID_WORKER` / `MB_ID_DATACENTER` | `1` / `1` | Snowflake |

生产 profile 额外必填（见 `application-prod.yml`，缺了会 fail-fast）：`MB_DB_HOST` `MB_DB_PORT` `MB_DB_NAME` `MB_DB_USERNAME` `MB_DB_PASSWORD` `MB_REDIS_HOST` `MB_REDIS_PORT` `MB_REDIS_PASSWORD` `MB_CORS_ALLOWED_ORIGINS`。JWT 在 prod 走 `MB_SA_TOKEN_JWT_SECRET`（代码）/ 文档里的 `MB_JWT_SECRET` 名称尚未对齐。

完整清单以 [docs/specs/backend/09-config-management.md](docs/specs/backend/09-config-management.md) 为准，但以 **当前 yml 绑定名为准**。

### 前端

| 变量 | 默认 | 说明 |
|------|------|------|
| `VITE_WECHAT_MP_APP_ID` | `wx_dev_placeholder` | 复制 `client/.env.example` 即可；开发占位 |
| `VITE_API_BASE_URL` | 未使用 | 类型声明有，运行时 `api-sdk` 走相对路径 `/api`，由 Vite proxy 转到 8080 |

## 这次为跑通栈实际设置的值

- **未创建根目录 `.env`**，使用 compose / Spring 默认值。
- 复制了 `client/.env.example` → `client/.env` 以及 `client/apps/web-admin/.env.example` → `client/apps/web-admin/.env`（只有 `VITE_WECHAT_MP_APP_ID=wx_dev_placeholder`）。这两个文件被 gitignore，不会提交。
- `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64`
- 创建了 `/var/lib/meta-build/files`（文件上传目录，启动本身不强制）。
- **没有**设置 `MB_SA_TOKEN_JWT_SECRET`（dev profile 自带开发值）。
- **没有**发明任何生产密钥。

## Cursor Cloud Agents 要可复现，需要保存的环境

仓库已提供 [`.cursor/environment.json`](.cursor/environment.json)。在 Cloud Agents 控制台保存环境时建议：

1. **install**：安装 `docker.io` + `docker-compose-v2` + JDK 21；`pnpm install`；`./mvnw -pl mb-admin -am package -DskipTests`。install 必须能结束，不要在这里挂服务。
2. **start**：启动 dockerd（若尚未运行）→ `docker compose up -d` → 等 PG/Redis healthy → `java -jar mb-admin-0.1.0-SNAPSHOT.jar` → `vite --host 0.0.0.0 --port 5173`。
3. **快照**：在 Docker 镜像、Maven 依赖、pnpm store、fat jar 都就绪后再 snapshot，避免每次冷启动。
4. **暴露端口**：`5173`（前端）、`8080`（后端）。15432 / 16379 仅本机给后端用。
5. **密钥**：本地/dev **不必**在 Secrets 里填任何值。不要为了跑通去编 JWT / DB 密码。
6. **嵌套 VM 注意**：若 `docker compose up` 报 overlay `invalid argument`，给 dockerd 加 `{"storage-driver":"vfs"}`（`/etc/docker/daemon.json`）后重启 daemon。这是环境限制，不是业务配置。
7. **不要**把旧的 `.env.example`（5432/6379）复制成 `.env`。

更细的架构阅读路径见 [AGENTS.md](./AGENTS.md)。
