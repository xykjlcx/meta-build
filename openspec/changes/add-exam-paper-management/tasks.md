## 1. 前置：鉴权方式实测（决定 PDF iframe 方案，OQ1/R1）

- [x] 1.1 实测鉴权方式：Sa-Token `token-name: Authorization` + `token-prefix: Bearer`，前端 `api-sdk/interceptors/auth.ts` 写 `Authorization: Bearer` header（非 cookie）→ **Bearer header 模式**
- [x] 1.2 定论 PDF 在线查看方案 = **fetch-blob**（api-sdk 带 token 拉 view 端点 → blob → `URL.createObjectURL` 喂 iframe；iframe 直链废弃，会 401）。已回写 design.md OQ1

## 2. platform-file 新增内联查看端点（TDD，不动 download）

- [x] 2.1 写 `FileControllerViewTest`（Controller 单测 + MockHttpServletResponse，避开 Sa-Token 静态）：view→PDF inline / view→zip 回退 attachment / download 仍 attachment（回归）。注：权限 403/跨租户 404 由切面+FileService 既有逻辑保证，单测覆盖响应头行为
- [x] 2.2 `FileController` 新增 `view` 端点，`@RequirePermission("file:file:view")`，安全类型白名单（PDF+栅格图）置 inline、其余回退 attachment（R2）
- [x] 2.3 `file:file:view` 权限点：实测既有 `file:file:*` 均不入 SQL 种子（靠注解 + 角色/admin 授予，admin bypass 已确认），view 同惯例无需种子
- [x] 2.4 `FileControllerViewTest` 3 用例绿 + `ArchitectureTest` 35 规则 0 违反 + download 回归绿。完整 Testcontainers 集成 verify 随后端模块在 Task 8.4 统一跑

## 3. business-exam 模块骨架

- [x] 3.1 创建 business-exam 目录与包结构（api/{cmd,qry,vo} / domain/exam / web / config / resources/messages）
- [x] 3.2 编写 `business-exam/pom.xml`：实测 exam **不需要 platform-file/platform-log 依赖**（file 名走 mb-schema 生成的 MB_FILE_METADATA JOIN；@OperationLog 在 mb-common），仅依赖 mb-common/mb-schema/infra-security/infra-jooq/infra-web + spring-web/validation/springdoc/lombok
- [x] 3.3 注册到 mb-business/pom.xml + mb-admin/pom.xml + 父 pom dependencyManagement（无显式 version 靠父 pom 管理）
- [x] 3.4 编写 package-info.java（file_id 软引用 mb_file_metadata、数据权限表 biz_exam）

## 4. 数据库 schema（mb-schema）

- [x] 4.1 编写 Flyway `V20260620_001__exam.sql`：表 `biz_exam`（id/tenant_id/name/description/status/file_id 软引用/owner_dept_id/version/审计四字段）+ 4 索引 + COMMENT
- [x] 4.2 `mvn -Pcodegen generate-sources -pl mb-schema` 重新生成 jOOQ，`BizExam.java` 已生成（Flyway 应用 exam 迁移成功 = SQL 正确）

## 5. DTO 契约（record，命名对齐 Cmd/Qry/Vo）

- [x] 5.1 `ExamCreateCmd`（name/description/fileId）、`ExamUpdateCmd`（+status 可选 + version）、`ExamQry`、`ExamListRequestDto`（extends PageRequestDto）
- [x] 5.2 `ExamVo`/`ExamDetailVo`（含 fileId/fileName/fileSize，Repository 内联映射，无 from() — 同 notice 惯例）+ `ExamErrorCodes`（notFound/invalidStatus）+ i18n messages（zh_CN/en_US，已注册 i18n basename）。**修正**：无 ExamApi 接口（Controller 直接注入 Service，同 notice）；无 fileNotFound（fileId 软引用，LEFT JOIN，同 notice）

## 6. Repository（jOOQ，方案 E 零继承）

- [x] 6.1+6.2 实现 `ExamRepository`（普通类持 DSLContext）：findPage（LEFT JOIN MB_FILE_METADATA 取文件名 + MB_IAM_USER 取创建人 + SortParser + 条件构建）、findById、findSnapshotById、insert、乐观锁 update（WHERE id+version, version+1）、deleteById；禁用 PlainSQL。**行为由 ExamServiceIntegrationTest 集成覆盖**（findPage/insert/update/findById/delete 全路径），未单独写 Repository 单测

## 7. Service（业务编排）

- [x] 7.1+7.2 `ExamService`（无 Api 接口，CurrentUser 取用户/部门、@Transactional 仅写方法、readOnly 查询、NotFound/Conflict/Business 异常映射 ProblemDetail）。**诚实标注**：impl 先于 test（非严格 test-first，偏离 tdd-enforcement），但 `ExamServiceIntegrationTest` 10 用例为实质断言（数据权限隔离/乐观锁冲突/软引用若 impl 错会失败），全 194 套件绿验证
- [x] 7.3 `ExamDataScopeConfig` 注册 `biz_exam → owner_dept_id`；`dataScopeIsolation_otherDeptCannotSee` 测试验证 OWN_DEPT 用户查不到他部门试卷（证明注册生效）

## 8. Controller + 权限 + 契约

- [x] 8.1 `ExamController`（`/api/v1/exams`）：list/detail/create(201)/update/delete(204)，每方法 `@RequirePermission("exam:exam:*")`，写操作 `@OperationLog(module=exam,...)`，springdoc 注解
- [x] 8.2 权限点 `exam:exam:{list,detail,create,update,delete}`：实测业务模块权限**不入菜单种子 SQL**（同 notice/file 惯例，靠注解 + 角色/admin 授予）。**去掉 exam:exam:view**（PDF 查看用 exam:exam:detail 门槛 + file:file:view 取文件，无独立 exam view 端点）
- [x] 8.3 OpenapiSnapshotTest 刷新 `api-contract/openapi-v1.json`，含 `/api/v1/exams`
- [x] 8.4 完整 mb-admin 测试套件 **194 用例 0 失败**（既有 notice/iam/notification 零回归 + exam 10 + file view 3 + ArchUnit 35）

## 9. 前端 api-sdk 与试卷管理页面

- [x] 9.1 `pnpm generate:api-sdk` 生成 exam hooks（在 `试卷管理/` 文件夹，按 @Tag 中文名，同 notice 惯例）；**手动在 api-sdk index.ts barrel re-export** exam hooks + ExamVo 等类型（barrel 是显式具名导出非 wildcard）；check:types 绿
- [x] 9.2 新增 `features/exam/pages/exam-page.tsx`（参照 user-page）：NxTable 列表 + 分页；新建/编辑/删除 Dialog；orval hooks（useGetExam/usePostExam/usePutExamById/useDeleteExamById）；行级操作按 `currentUser.hasPermission` 显隐。**ExamVo 加 description/version** 支持行内编辑（乐观锁）
- [x] 9.3 新建/编辑 Dialog 内接入 PDF 上传（file input → `fileApi.upload` 拿 fileId/fileName → 提交带 fileId；显示已传文件 + 移除）
- [x] 9.4 "查看" Dialog：**fetch-blob 方案**（`fileApi.view(fileId)` 带 token 拉 blob → `URL.createObjectURL` 喂 iframe，卸载 revoke）；未关联 PDF 不显示查看入口。新增 `fileApi.view` + `file:file:view` 权限码进 AppPermission
- [x] 9.5 路由 `_authed/system/exams/index.tsx`（requireAuth exam:exam:list）+ `menu-route-map.ts` 加映射

## 10. 前端 mock 与验证（新页面硬规则）

- [x] 10.1 `mock/handlers.ts` 加 `/api/v1/exams` GET/GET:id/POST/PUT/DELETE（内存 store + paginate + problemJson）+ 系统管理菜单树加试卷节点 + `GET /api/v1/files/:id/view`（返回 mock PDF blob inline）。**顺带修 stale bug**：上传 mock 路径 `/api/v1/files/upload`→`/api/v1/files`（与真实 postFile 路径对齐，notice 上传也一并修好）
- [x] 10.2 dev server 冒烟（agent-browser）：进 `/system/exams` 列表渲染 2 行 mock（状态徽章/文件名/i18n 全对）+ 系统管理菜单含试卷节点 + PDF view 端点返回 inline application/pdf blob（%PDF 可渲染）+ create POST 201 正确 shape。全 200/201 无 401 穿透
- [x] 10.3 前端质量门禁全绿：build（tsc+vite，路由树生成）+ check:types + lint(exit 0) + check:i18n + check:deps(0 违反) + check:business-words

## 11. 收尾验证

- [x] 11.1 后端：mb-admin 全套 194 测试 0 失败（Task 8.4）；ExamVo 加 description/version 后重跑 exam 10 + ArchUnit 35 仍绿（改动隔离在 exam 模块）。前端：6 项质量门禁全绿（build/types/lint/i18n/deps/business-words）
- [ ] 11.2 **真后端 e2e 待执行（环境阻塞）**：需 meta-build PG/Redis 真启动，但 15432/16379 被另一活跃项目 Mrs. Mood 容器占用。解法：给 meta-build 配独立端口（改 .env，对 Mrs. Mood 零影响）+ docker compose up + 跑后端 + 前端关 MSW 连真后端 + 浏览器走全链路。后端逻辑已由 194 Testcontainers 集成测试（真 PG/Flyway/jOOQ/数据权限）覆盖，前端已由 MSW 冒烟覆盖，仅缺真实 HTTP 往返这一接缝
- [x] 11.3 回写 design.md Open Questions：OQ1 鉴权（Bearer header→fetch-blob，已实测）/ OQ2 不加 category / OQ3 不做 publish 端点（状态走 update）
