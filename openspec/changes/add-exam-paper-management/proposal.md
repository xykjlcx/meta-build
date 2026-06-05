## Why

meta-build 目前的业务样本只有 `business-notice`（M5 canonical reference），缺少一个"主数据 + 文件附件 + 在线预览"形态的业务模块样本。新增「试卷管理」既满足真实业务诉求（管理试卷主数据 + 上传试卷 PDF + 在浏览器内在线查看），又能作为第二个 canonical reference，验证 platform-file 模块被业务模块复用的链路，并补齐"PDF 在线查看"这一当前不存在的能力。

## What Changes

- 新增后端业务模块 `mb-business/business-exam`（参照 `business-notice` 与 `platform-iam` user 的 CRUD 模式）：试卷主数据的增删改查 + 分页列表 + 草稿/发布状态。
- 试卷与 PDF 文件解耦：试卷记录持有 `platform-file` 上传后返回的 `file_id`，不重复造文件存储。
- **platform-file 新增"在线查看"端点**：当前 `GET /api/v1/files/{id}/download` 写死 `Content-Disposition: attachment`（强制下载），无法在浏览器内 inline 预览。新增 `GET /api/v1/files/{id}/view` 返回 `Content-Disposition: inline`，使 PDF 能被浏览器原生 PDF 查看器内嵌渲染。
- 新增前端「试卷管理」页面（web-admin）：参照用户管理的"一体化列表页 + Dialog"模式，用 NxTable + orval 生成的 hooks；上传 PDF 复用文件上传组件；点击"查看"在 Dialog 内用 `<iframe>` 嵌入 `/api/v1/files/{id}/view` 实现在线查看（零新增前端依赖）。
- 新增权限点 `exam:exam:{list,detail,create,update,delete,view}` 与 `file:file:view`，并接入路由树/菜单树。
- 新增 MSW mock handler（项目硬规则：新页面必须同步 mock）。

## Capabilities

### New Capabilities
- `exam-paper-management`: 试卷主数据的全生命周期管理（创建、编辑、删除、分页查询、草稿/发布状态切换），以及试卷 PDF 的上传关联与在线查看。
- `file-inline-view`: 在 platform-file 既有上传/下载之上，新增受权限保护的"内联查看"能力，使 PDF（及其他浏览器可内联渲染的类型）能以 `Content-Disposition: inline` 提供，支撑浏览器内在线预览。

### Modified Capabilities
<!-- 无既有 capability 的 requirement 变更（openspec/specs/ 当前为空，platform-file 既有行为不被改写，仅新增端点） -->

## Impact

- **新增后端模块**：`server/mb-business/business-exam/`（Controller / Service / Repository / DTO / Flyway）。
- **新增数据表**：`biz_exam`（试卷主表，`biz_` 前缀，含 `owner_dept_id` 数据权限字段 + 审计字段 + version）。
- **改动 platform-file**：新增 `FileController#view` 端点 + `file:file:view` 权限点（不改写既有 download 行为）。
- **改动 mb-schema**：新增 Flyway 迁移脚本 + jOOQ 重新 codegen。
- **改动 mb-business / mb-admin pom**：注册新模块 + 依赖。
- **改动 DataScopeConfig**：注册 `biz_exam` 受保护表（漏注册 = 超权风险）。
- **新增前端页面**：`web-admin` 试卷管理路由 + 页面 + MSW mock + 菜单/路由映射。
- **契约链路**：OpenAPI 基线更新 → orval 重新生成 api-sdk → 前端类型对齐。
- **前端依赖**：零新增（PDF 在线查看走浏览器原生 viewer + iframe；若后续需要分页/缩放/批注等富交互再评估引入 react-pdf）。
