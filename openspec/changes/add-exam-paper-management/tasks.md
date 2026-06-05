## 1. 前置：鉴权方式实测（决定 PDF iframe 方案，OQ1/R1）

- [x] 1.1 实测鉴权方式：Sa-Token `token-name: Authorization` + `token-prefix: Bearer`，前端 `api-sdk/interceptors/auth.ts` 写 `Authorization: Bearer` header（非 cookie）→ **Bearer header 模式**
- [x] 1.2 定论 PDF 在线查看方案 = **fetch-blob**（api-sdk 带 token 拉 view 端点 → blob → `URL.createObjectURL` 喂 iframe；iframe 直链废弃，会 401）。已回写 design.md OQ1

## 2. platform-file 新增内联查看端点（TDD，不动 download）

- [x] 2.1 写 `FileControllerViewTest`（Controller 单测 + MockHttpServletResponse，避开 Sa-Token 静态）：view→PDF inline / view→zip 回退 attachment / download 仍 attachment（回归）。注：权限 403/跨租户 404 由切面+FileService 既有逻辑保证，单测覆盖响应头行为
- [x] 2.2 `FileController` 新增 `view` 端点，`@RequirePermission("file:file:view")`，安全类型白名单（PDF+栅格图）置 inline、其余回退 attachment（R2）
- [x] 2.3 `file:file:view` 权限点：实测既有 `file:file:*` 均不入 SQL 种子（靠注解 + 角色/admin 授予，admin bypass 已确认），view 同惯例无需种子
- [x] 2.4 `FileControllerViewTest` 3 用例绿 + `ArchitectureTest` 35 规则 0 违反 + download 回归绿。完整 Testcontainers 集成 verify 随后端模块在 Task 8.4 统一跑

## 3. business-exam 模块骨架

- [ ] 3.1 创建 `server/mb-business/business-exam/` 目录与包结构（`api/{cmd,query,vo}` / `domain/exam` / `web` / `config` / `resources/messages`），参照 business-notice 目录树
- [ ] 3.2 编写 `business-exam/pom.xml`（parent=mb-business，依赖 mb-common/mb-schema/infra-security/infra-jooq/infra-web/platform-file/platform-log + spring-web/validation/springdoc/lombok）
- [ ] 3.3 在 `mb-business/pom.xml` 注册 `<module>business-exam</module>`，在 `mb-admin/pom.xml` 添加 `business-exam` 依赖
- [ ] 3.4 编写 `package-info.java`（声明跨模块依赖 platform-file::api、数据权限表 biz_exam）

## 4. 数据库 schema（mb-schema）

- [ ] 4.1 编写 Flyway `V<yyyymmdd>_<nnn>__business_exam_main.sql`：表 `biz_exam`（id snowflake / tenant_id / name / description / status SMALLINT default 0 / file_id BIGINT NULL / owner_dept_id NOT NULL / version / 审计四字段），加索引 `(tenant_id,status)`、`(tenant_id,owner_dept_id)`、`(tenant_id,created_at desc)`，含 COMMENT
- [ ] 4.2 `mvn -Pcodegen generate-sources -pl mb-schema` 重新生成 jOOQ 代码，commit 生成产物（`BizExamRecord` 等）

## 5. DTO 契约（record，命名对齐 Cmd/Query/Vo）

- [ ] 5.1 `ExamCreateCmd`（name @NotBlank、description @Size、fileId 可选）、`ExamUpdateCmd`（含 version）、`ExamListRequestDto`（HTTP 边界：page/size/sort/keyword/status）、`ExamListQuery`（归一化后）
- [ ] 5.2 `ExamVo`（列表行）、`ExamDetailVo`（含关联 PDF 文件信息：fileId/originalName），各带手写 `from(BizExamRecord, ...)` 工厂；`ExamApi` 接口 + `ExamErrorCodes`（`exam.notFound`/`exam.fileNotFound` 等）+ i18n messages（zh_CN/en_US）

## 6. Repository（jOOQ，方案 E 零继承）

- [ ] 6.1 先写 Repository 行为测试（findListPage 条件/分页、insert、乐观锁 update 返回影响行数、findById）（看失败）
- [ ] 6.2 实现 `ExamRepository`（普通类持 `DSLContext`，条件分页查询、insert 填审计、乐观锁 update `WHERE id=? AND version=?` + version+1、delete、findById），禁用 PlainSQL API，绿

## 7. Service（TDD，业务编排）

- [ ] 7.1 先写 `ExamService` 失败集成测试（放 `mb-admin/src/test/java`）：有/无权限创建、名称空校验、关联 fileId 不存在报 `exam.fileNotFound`、更新乐观锁冲突、删除不删文件、**数据权限隔离**（部门 A 创建、部门 B 查不到）（看失败）
- [ ] 7.2 实现 `ExamService implements ExamApi`：通过 `CurrentUser` 取用户、`FileApi` 校验 fileId 存在、`@Transactional` 仅写方法、只读查询 `readOnly=true`、ProblemDetail 异常，绿
- [ ] 7.3 在 `DataScopeConfig` 注册 `registry.register("biz_exam", "owner_dept_id")`（漏注册=超权），补数据权限断言测试通过

## 8. Controller + 权限 + 契约

- [ ] 8.1 实现 `ExamController`（`/api/v1/exams`）：list/getById/create(201)/update/delete(204)，每方法 `@RequirePermission("exam:exam:*")`，写操作加 `@OperationLog`，springdoc `@Operation`/`@Tag` 注解
- [ ] 8.2 登记 `exam:exam:{list,detail,create,update,delete,view}` 权限点 + 菜单种子数据
- [ ] 8.3 更新 OpenAPI 基线 `api-contract/openapi-v1.json` 并 commit（rules：契约变更收尾顺序）
- [ ] 8.4 `mvn -pl mb-admin -am verify` 全绿（单测+集成+ArchUnit）

## 9. 前端 api-sdk 与试卷管理页面

- [ ] 9.1 `pnpm generate:api-sdk`（orval 从更新后的 OpenAPI 生成 exam controller hooks），`pnpm check:types` 通过
- [ ] 9.2 新增试卷管理页面（参照 `features/upms/pages/user-page.tsx`）：NxTable 列表 + 关键词/状态筛选 + 分页；新建/编辑/删除 Dialog；用 orval hooks（useGetExam/usePostExam/usePutExamById/useDeleteExamById）；行级操作按 `currentUser.hasPermission` 显隐
- [ ] 9.3 新建/编辑 Dialog 内接入 PDF 上传（复用文件上传组件 → platform-file 上传拿 fileId → 提交时带 fileId）
- [ ] 9.4 "查看" Dialog：按 Task 1.2 结论实现 PDF 在线查看（iframe 直链 view 端点 或 fetch blob 喂 iframe）；试卷未关联 PDF 显示空状态
- [ ] 9.5 新增路由 `_authed/system/exams/index.tsx`（`requireAuth({permission:'exam:exam:list'})`）+ `menu-route-map.ts` 加 `exam:exam:list → /system/exams` 映射

## 10. 前端 mock 与验证（新页面硬规则）

- [ ] 10.1 在 `mock/handlers.ts` 补全 `/api/v1/exams` 的 GET/POST/PUT/DELETE handler（内存 store + paginate + problemJson）+ 菜单树加试卷菜单节点 + `file:file:view` 相关 mock（dev 不穿透）
- [ ] 10.2 dev server 冒烟：进入试卷管理页，跑通增删改查 + 上传 PDF + 在线查看，确认无 401 穿透
- [ ] 10.3 `pnpm build` + `pnpm check:types` + `pnpm lint` + `pnpm check:i18n` 全绿

## 11. 收尾验证

- [ ] 11.1 后端 `mvn -pl mb-admin -am verify` + 前端全量质量检查（12 项）双绿
- [ ] 11.2 端到端验收：后端真启动（非 mock）+ 前端连真后端，走通 创建试卷→上传 PDF→列表→在线查看 PDF→编辑→删除 全链路（G1：实测到业务可用终态）
- [ ] 11.3 回写 design.md 的 Open Questions 结论（OQ1 鉴权方式 / OQ2 是否加 category / OQ3 是否要 publish 端点）
