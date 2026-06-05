## ADDED Requirements

### Requirement: 文件内联查看端点

platform-file 模块 SHALL 在既有上传/下载之外，新增受权限保护的"内联查看"端点 `GET /api/v1/files/{id}/view`，返回 `Content-Disposition: inline`（而非 `attachment`），使浏览器可内联渲染（如 PDF 走浏览器原生查看器）。该端点 MUST 校验 `file:file:view` 权限，且 MUST 遵守与下载端点一致的租户/数据权限隔离。既有 `GET /api/v1/files/{id}/download`（`attachment` 强制下载）行为 MUST 保持不变。

#### Scenario: 内联查看 PDF

- **WHEN** 拥有 `file:file:view` 权限的用户请求 `GET /api/v1/files/{id}/view`，目标为一个 PDF 文件
- **THEN** 系统以 200 流式返回文件内容，`Content-Type` 为文件实际 MIME（如 `application/pdf`），`Content-Disposition` 为 `inline; filename*=UTF-8''<encoded-name>`，浏览器内联渲染而非弹出下载

#### Scenario: 既有下载端点不受影响

- **WHEN** 用户请求 `GET /api/v1/files/{id}/download`
- **THEN** 系统仍返回 `Content-Disposition: attachment`，强制下载行为与改动前完全一致

#### Scenario: 无 view 权限被拒绝

- **WHEN** 不具备 `file:file:view` 权限的用户请求内联查看端点
- **THEN** 系统返回 403 ProblemDetail，不返回文件内容

#### Scenario: 跨租户访问被隔离

- **WHEN** 用户请求查看不属于其租户的文件 ID
- **THEN** 系统返回 404 ProblemDetail（与下载端点一致的隔离语义），不泄露文件存在性
