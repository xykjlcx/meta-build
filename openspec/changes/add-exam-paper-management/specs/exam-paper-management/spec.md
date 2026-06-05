## ADDED Requirements

### Requirement: 试卷分页列表查询

系统 SHALL 提供试卷的分页列表查询，支持按关键词（试卷名称）、状态筛选，并遵守数据权限（仅返回当前用户数据权限范围内的试卷）。列表查询 MUST 校验 `exam:exam:list` 权限。

#### Scenario: 有权限用户分页查询试卷

- **WHEN** 拥有 `exam:exam:list` 权限的用户请求 `GET /api/v1/exams?page=1&size=20`
- **THEN** 系统返回 `PageResult<ExamVo>`，含 content / totalElements / totalPages / page / size，且仅包含其数据权限范围内的试卷

#### Scenario: 按关键词与状态筛选

- **WHEN** 用户请求 `GET /api/v1/exams?keyword=高数&status=1`
- **THEN** 系统只返回名称包含"高数"且状态为已发布（1）的试卷分页结果

#### Scenario: 无权限用户被拒绝

- **WHEN** 不具备 `exam:exam:list` 权限的用户请求试卷列表
- **THEN** 系统返回 403，响应体为 `application/problem+json` 的 ProblemDetail

### Requirement: 试卷详情查询

系统 SHALL 提供按 ID 查询单个试卷详情的能力，返回试卷主数据及其关联的 PDF 文件信息（file_id、原始文件名）。MUST 校验 `exam:exam:detail` 权限。

#### Scenario: 查询存在的试卷

- **WHEN** 有权限用户请求 `GET /api/v1/exams/{id}`，且该试卷存在且在其数据权限范围内
- **THEN** 系统返回 `ExamDetailVo`，含名称、描述、状态、关联 PDF 文件信息、审计字段

#### Scenario: 查询不存在的试卷

- **WHEN** 用户请求一个不存在的试卷 ID
- **THEN** 系统返回 404 ProblemDetail，错误码 `exam.notFound`，不泄露其他信息

### Requirement: 创建试卷

系统 SHALL 允许有权限用户创建试卷。创建时试卷名称为必填，可关联一个已上传的 PDF 文件（file_id），新建试卷状态默认为草稿（0）。MUST 校验 `exam:exam:create` 权限，并自动填充审计字段与数据权限归属部门（owner_dept_id）。

#### Scenario: 成功创建试卷

- **WHEN** 拥有 `exam:exam:create` 权限的用户提交合法的 `ExamCreateCmd`（含名称，可选 fileId）
- **THEN** 系统创建试卷记录，状态为草稿（0），返回 HTTP 201 与 `ExamDetailVo`，并自动写入 created_by / owner_dept_id

#### Scenario: 名称为空被拒绝

- **WHEN** 用户提交名称为空的创建请求
- **THEN** 系统返回 400 ProblemDetail（校验失败），不创建记录

#### Scenario: 关联的文件为软引用（不做存在性预校验）

- **WHEN** 用户提交的 fileId 在 platform-file 中不存在
- **THEN** 系统仍创建试卷记录（fileId 为软引用，对齐 business-notice 既有模式），详情查询时 LEFT JOIN mb_file_metadata 得到的文件名为 null；fileId 由前端上传流程保证有效，不做后端存在性预校验

### Requirement: 更新试卷

系统 SHALL 允许有权限用户更新试卷的名称、描述与关联 PDF 文件。更新 MUST 使用乐观锁（version）防止并发覆盖，并 MUST 校验 `exam:exam:update` 权限。

#### Scenario: 成功更新试卷

- **WHEN** 有权限用户提交合法的 `ExamUpdateCmd`（含正确 version）
- **THEN** 系统更新对应字段，version 自增 1，更新 updated_by / updated_at，返回更新后的 `ExamDetailVo`

#### Scenario: 并发冲突

- **WHEN** 两个用户基于同一 version 并发更新同一试卷，后提交者携带的 version 已过期
- **THEN** 后提交者收到并发冲突错误（ProblemDetail），数据不被静默覆盖

### Requirement: 删除试卷

系统 SHALL 允许有权限用户删除试卷。删除试卷记录不级联删除底层 PDF 文件（文件由 platform-file 独立管理）。MUST 校验 `exam:exam:delete` 权限。

#### Scenario: 成功删除试卷

- **WHEN** 有权限用户请求 `DELETE /api/v1/exams/{id}`，试卷存在且在其数据权限范围内
- **THEN** 系统删除试卷记录，返回 HTTP 204，底层 PDF 文件不受影响

#### Scenario: 删除不存在的试卷

- **WHEN** 用户请求删除一个不存在的试卷 ID
- **THEN** 系统返回 404 ProblemDetail

### Requirement: 试卷 PDF 在线查看

系统 SHALL 支持在浏览器内在线查看试卷关联的 PDF，而非强制下载。因项目为 Bearer header 鉴权（iframe 直链带不上 token），前端 MUST 通过 api-sdk（带 token）fetch 内联查看端点取 blob，再以 `URL.createObjectURL` 喂 `<iframe>`/`<object>` 渲染。查看入口由 `exam:exam:detail`（能看试卷即可看其 PDF）+ 文件层 `file:file:view` 共同把关（去除冗余的 exam:exam:view，无独立 exam view 端点）。

#### Scenario: 在线查看试卷 PDF

- **WHEN** 拥有 `exam:exam:detail` 与 `file:file:view` 权限的用户在试卷列表点击"查看"，且该试卷已关联 PDF
- **THEN** 前端经 api-sdk 带 token fetch `/api/v1/files/{fileId}/view` 得到 PDF blob，`URL.createObjectURL` 后在预览 Dialog 的 `<iframe>` 内由浏览器原生 PDF 查看器内联渲染

#### Scenario: 试卷未关联 PDF

- **WHEN** 用户对一个未关联 PDF 的试卷点击"查看"
- **THEN** 前端给出"暂无 PDF"的空状态提示，不发起文件请求

### Requirement: 前端试卷管理页面

系统 SHALL 提供 web-admin 试卷管理页面，采用与用户管理一致的"一体化列表页 + Dialog"模式，使用 NxTable 展示分页列表，使用 orval 生成的 hooks 调用后端，并按权限控制行级操作的可见性。新页面 MUST 同步提供 MSW mock handler，且 MUST 接入路由树与菜单树。

#### Scenario: 列表页渲染与分页

- **WHEN** 用户进入 `/system/exams`（或对应路由）
- **THEN** 页面用 NxTable 渲染试卷分页列表，支持翻页、关键词/状态筛选，列含名称、状态徽章、关联 PDF、操作列

#### Scenario: 行级操作按权限显隐

- **WHEN** 当前用户不具备 `exam:exam:update` 权限
- **THEN** 该行的"编辑"操作在操作菜单中不可见（与用户管理一致的 `currentUser.hasPermission` 行级控制）

#### Scenario: dev 环境 mock 不穿透

- **WHEN** 在 dev server（MSW 开启）下访问试卷管理页面并执行增删改查
- **THEN** 所有 `/api/v1/exams` 请求命中 MSW mock handler，返回合理数据，不出现 401 穿透或网络错误
