## Context

meta-build 当前唯一的业务模块样本是 `business-notice`（M5 canonical reference）。本次新增「试卷管理」模块，形态是"业务主数据 + PDF 文件附件 + 在线预览"，与用户管理（`platform-iam` 的 user）的 CRUD 模式高度同构，但额外引入文件关联与在线查看两个新维度。

已通过实际读码确认的关键现状（约束基线）：

- **后端 CRUD 模板**：`platform-iam` user 走 Controller(`web/`) → Service(`domain/`) → Repository(jOOQ，方案 E 零继承) → DTO(`Cmd`/`Query`/`Vo`)；分页用 `PageRequestDto`(HTTP 边界) → `PaginationPolicy.normalize()` → `PageQuery` → `PageResult`；权限码 `iam:user:*`，仅在 Controller 层 `@RequirePermission`。
- **业务模块容器**：`mb-business`，参照 `business-notice` 目录树；业务表前缀 `biz_`（ADR-0009），平台表才用 `mb_`。
- **文件模块**：`platform-file` 已有 `POST /api/v1/files`（上传，SHA-256 内容寻址 + 本地分级目录存储 + MIME/扩展名/大小白名单）、`GET /api/v1/files/{id}/download`、`DELETE /api/v1/files/{id}`。**下载端点写死 `Content-Disposition: attachment`，无 inline 预览端点**（`FileController.java:44-60` 实测）。文件元数据表 `mb_file_metadata`，已支持 `application/pdf` 白名单。
- **前端 CRUD 模板**：用户管理是"一体化列表页 + Dialog"（`features/upms/pages/user-page.tsx`），NxTable 渲染列表，**orval 生成的 hooks**（`useGetUser`/`usePostUser`…）调用后端，行级操作按 `currentUser.hasPermission` 显隐；路由 `_authed/system/users/index.tsx` 用 `requireAuth({permission})` 守卫；`menu-route-map.ts` 维护权限→路径映射；MSW mock 在 `mock/handlers.ts`。
- **前端无 PDF 库**（实测 `package.json` 无 react-pdf / pdfjs-dist）。
- **契约链路**：springdoc → `api-contract/openapi-v1.json` → orval → `@mb/api-sdk` → 前端 tsc 校验漂移。

## Goals / Non-Goals

**Goals:**

- 新增 `business-exam` 后端模块，提供试卷主数据 CRUD + 分页 + 草稿/发布状态，严格遵守项目硬约束（jOOQ 隔离、CurrentUser 门面、ProblemDetail、DataScope 注册、TDD）。
- 试卷与 PDF 解耦：试卷记录持 `file_id`，复用 platform-file 存储，不在 exam 模块重造文件能力。
- 在 platform-file 新增 `GET /api/v1/files/{id}/view`（`Content-Disposition: inline`），补齐"在线查看"能力，既有 download 行为零改写。
- 前端试卷管理页面对齐用户管理模式（NxTable + orval hooks + Dialog），PDF 在线查看用 `<iframe>` 嵌入 view 端点，零新增依赖。
- 作为第二个 canonical reference，验证 business 模块复用 platform 能力的链路。

**Non-Goals:**

- 不做试卷题目/题库/作答/评分等深度业务（本期 试卷 = 主数据 + 一个 PDF 附件）。
- 不引入 react-pdf / pdfjs 等富 PDF 交互（分页缩放批注等）——浏览器原生 viewer 已满足"在线查看"。
- 不改写 platform-file 既有上传/下载/删除行为，仅新增 view 端点。
- 不做多文件/多版本试卷附件（一份试卷关联一个 PDF；多版本留待后续）。
- 不做 PDF 内容解析/OCR/水印。

## Decisions

### D1：试卷模块归属 `mb-business/business-exam`，表 `biz_exam`

- **选择**：新建 `server/mb-business/business-exam`，包 `com.metabuild.business.exam`，主表 `biz_exam`，参照 `business-notice` 目录树与 `platform-iam` user 的 CRUD 写法。
- **理由**：试卷是领域业务（使用者扩展位），不是平台能力；CLAUDE.md 明确 `mb-business` 是业务模块容纳地，`biz_` 前缀（ADR-0009）。
- **备选**：放 `mb-platform` —— 否决，平台层是 meta-build 官方稳定能力，试卷属业务。

### D2：试卷与 PDF 解耦，exam 持 `file_id`（不在 exam 存文件）

- **选择**：`biz_exam.file_id BIGINT NULL` 软引用 `mb_file_metadata.id`。上传走前端文件上传组件 → `platform-file` 上传端点拿到 fileId → 创建/更新试卷时带上 fileId。文件名/大小通过 Repository **LEFT JOIN `mb_file_metadata`**（mb-schema 生成的 `MB_FILE_METADATA` 表）取得。
- **理由**：platform-file 已解决存储/去重/校验；解耦让试卷模块聚焦主数据，也验证 platform 复用链路（canonical reference 价值之一）。
- **备选**：exam 模块自管文件存储 —— 否决，重复造轮子。
- **实现修正（2026-06-06 读码纠偏，[[spec-assumes-existing-code-supports]]）**：原 v1 设计写"依赖 platform-file 的 `FileApi` 校验 fileId"是错的——**platform-file 的 api 包没有 FileApi**（只有 FileStorage/FileErrorCodes/vo）。实测 business-notice 的真实模式是：**只存 file_id（软引用，无 FK、无存在性校验），用 LEFT JOIN `mb_file_metadata` 取文件名**。exam 照此模式：**不依赖 platform-file Maven 模块、无 FileApi、无 fileNotFound 预校验**（fileId 来自上传必有效；不存在则 LEFT JOIN 文件名为 null，不报错）。仅依赖 mb-schema 生成的 `MB_FILE_METADATA` 表做 JOIN。

### D3：PDF 在线查看 = 新增 inline 端点 + 前端 iframe（不引 PDF 库）

- **选择**：platform-file 新增 `GET /api/v1/files/{id}/view`，与 download 端点同实现但 `Content-Disposition: inline`，新增 `file:file:view` 权限。前端在预览 Dialog 内 `<iframe src="/api/v1/files/{fileId}/view">`，由浏览器原生 PDF viewer 渲染。
- **理由**：当前 download 写死 attachment 无法内联（实测）；浏览器原生 viewer 满足"在线查看"诉求且零新增前端依赖，契合项目"不过度工程化 + 简洁执念"。
- **备选**：① 改 download 端点支持 inline 参数 —— 否决，污染既有端点语义、增加回归面，新增端点更干净（spec 要求 download 行为不变）。② 引入 react-pdf/pdfjs —— 否决，本期不需要分页/缩放/批注，增包体积与维护成本；列为未来富交互的可选项。
- **认证注意**：iframe 的 GET 请求由浏览器发起，鉴权依赖 Cookie/Session 自动携带；若项目用 Bearer token（Sa-Token header 模式）则 iframe 默认带不上 token。**实现期必须实测确认鉴权传递方式**（见风险 R1），这是"差一字就错"的点，按 [[adversarial-review-can-also-err]] 纪律以实测为准，不在设计阶段拍死。

### D4：前端沿用"一体化列表页 + Dialog"，NxTable + orval hooks

- **选择**：试卷管理页面照搬用户管理结构：单页 NxTable 列表 + 新建/编辑/删除/查看 Dialog；API 用 orval 从 OpenAPI 生成的 hooks（先后端出契约 → orval 生成 → 前端用）；表单沿用用户管理的手写校验 state 模式（与现状一致，避免引入未被用户管理采用的 NxForm 造成不一致）。
- **理由**：与既有页面一致性 > 局部最优（[[feedback_consistency_over_local_optimum]]）；orval 是项目契约驱动的既定方式（手写 API 是反模式，见 rules `orval-hooks-over-handwritten`）。
- **备选**：独立 list/detail/form 多路由 —— 否决，用户管理未这么做，保持一致。

### D5：状态模型最小化（草稿/已发布）

- **选择**：`biz_exam.status SMALLINT`，0=草稿、1=已发布（预留 2=已归档）。创建默认草稿；提供 update 改名/换 PDF；本期发布/归档可作为 status 字段的普通 update，不单独建复杂状态机端点（保持最小）。
- **理由**：试卷主数据 + 附件场景不需要重状态机；最小够用，后续需要再加 publish/archive 专用端点 + 事件。

### D6：数据权限 + 审计 + 乐观锁按项目标准

- `biz_exam` 含 `tenant_id` / `owner_dept_id`（数据权限）/ `version`（乐观锁）/ `created_by,created_at,updated_by,updated_at`（审计）。
- **必须**在 `DataScopeConfig` 注册 `registry.register("biz_exam", "owner_dept_id")`——漏注册 = 超权（README MUST 速查 #11）。
- Flyway 命名 `V<yyyymmdd>_<nnn>__business_exam_main.sql`（ADR-0008 时间戳）；jOOQ codegen 后 commit 生成代码。

## Risks / Trade-offs

- **[R1：iframe 鉴权传递]** view 端点受 `file:file:view` 权限保护，但 `<iframe>` 的 GET 由浏览器发起，能否带上鉴权取决于项目用 Cookie-session 还是 Bearer header。若是 header 模式，iframe 直链会 401 → **Mitigation**：实现期第一步用 curl + 浏览器实测鉴权方式；若 header 模式，改为前端 fetch（带 Authorization）取 blob → `URL.createObjectURL` 喂 iframe，或后端为 view 端点签发短时令牌。**不在设计阶段拍死，以实测为准（G1）。**
- **[R2：MIME 白名单与 inline 安全]** inline 渲染非 PDF 类型（如 SVG/HTML）有 XSS 风险 → **Mitigation**：view 端点 inline 仅对安全可内联类型（PDF/图片）放行，其余回退 attachment；exam 仅允许关联 PDF（上传校验 + 业务校验双重）。
- **[R3：删除试卷与文件生命周期]** 删除试卷不删底层文件，可能产生孤儿文件 → **Mitigation**：本期接受（platform-file 独立管理 + SHA-256 去重，孤儿成本低）；文件清理留作平台层 GC 议题，不在本模块范围。
- **[R4：契约链路顺序]** 前端 orval hooks 依赖后端 OpenAPI 基线先更新，顺序错会让前端引用不存在的 hook → **Mitigation**：tasks 严格按"后端实现 → OpenAPI 基线更新 → orval 生成 → 前端用"顺序（rules `contract-change-closeout-order`）。
- **[R5：TDD 落地]** 业务逻辑必须先写失败测试（项目硬约束）→ **Mitigation**：tasks 把 Service 测试拆为先写 test（看失败）再实现，commit 顺序 test 先于 feat。
- **[R6：跨模块依赖方向]** business-exam 依赖 platform-file api 必须只引 `api` 包（不引 domain），否则 ArchUnit 报错 → **Mitigation**：pom 仅依赖 platform-file，代码只用 `FileApi`/VO。

## Migration Plan

1. **后端 platform-file**：先以 TDD 加 `view` 端点 + `file:file:view` 权限（不动 download），`mvn -pl mb-admin verify` 绿。
2. **后端 business-exam**：建模块 → Flyway `biz_exam` → jOOQ codegen → Repository/Service(TDD)/Controller → DataScopeConfig 注册 → 集成测试（含权限 + 数据权限场景）。
3. **契约**：更新 `openapi-v1.json` 基线 → commit。
4. **前端**：orval 重新生成 api-sdk → 试卷管理页面（NxTable + hooks + Dialog + iframe 预览）→ MSW mock → 路由/菜单接入 → `pnpm build` + `pnpm check:types` + dev 冒烟。
5. **回滚**：模块自包含，回滚 = 撤模块注册（mb-business/mb-admin pom）+ 删 Flyway（未上生产前）/ 加反向迁移（已上生产）+ 撤前端路由。platform-file 的 view 端点是纯新增，回滚仅删该端点。

## Open Questions

- **OQ1（已定论，2026-06-06 实测）**：项目是 **Bearer header 鉴权**——`application.yml` Sa-Token `token-name: Authorization` + `token-prefix: Bearer`；前端 `api-sdk/interceptors/auth.ts` 用 `getToken()` 写 `Authorization: Bearer ${token}` header（非 cookie）。因此 `<iframe src="/.../view">` 由浏览器直接发起、**带不上 Authorization header → 必 401**。**结论：PDF 在线查看采用 fetch-blob 方案**——前端经 api-sdk（带 token）GET view 端点拿 blob → `URL.createObjectURL(blob)` → 喂 `<iframe>`/`<object>` 渲染；组件卸载时 `revokeObjectURL` 释放。iframe 直链方案废弃（R1 落地）。
- **OQ2（已定，2026-06-06）**：试卷未加"分类/科目"维度——本期按最小实现（name/description/status/file_id）。如需分类筛选，后续加 `category` 字段（一处 Flyway + DTO + 列表筛选）。
- **OQ3（已定，2026-06-06）**：未做发布/归档专用端点 + 领域事件——状态切换走 update 端点（ExamUpdateCmd.status，校验 0/1/2）。无独立 publish 端点、无 ExamPublishedEvent。如需发布副作用（通知/快照）再升级。
