-- ===== 仓库主表 =====
CREATE TABLE biz_warehouse (
    id              BIGINT PRIMARY KEY,
    tenant_id       BIGINT NOT NULL DEFAULT 0,
    code            VARCHAR(64) NOT NULL,         -- 仓库编码（租户内唯一）
    name            VARCHAR(200) NOT NULL,        -- 仓库名称
    address         VARCHAR(500),                 -- 仓库地址
    contact_name    VARCHAR(64),                  -- 联系人
    contact_phone   VARCHAR(32),                  -- 联系电话
    status          SMALLINT NOT NULL DEFAULT 1,  -- 0=停用 1=启用
    remark          VARCHAR(1000),                -- 备注
    owner_dept_id   BIGINT NOT NULL DEFAULT 0,    -- 数据权限字段
    version         INT NOT NULL DEFAULT 0,       -- 乐观锁
    created_by      BIGINT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by      BIGINT NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uk_warehouse_tenant_code ON biz_warehouse (tenant_id, code);
CREATE INDEX idx_warehouse_tenant_status ON biz_warehouse (tenant_id, status);
CREATE INDEX idx_warehouse_tenant_created ON biz_warehouse (tenant_id, created_at DESC);
CREATE INDEX idx_warehouse_tenant_dept ON biz_warehouse (tenant_id, owner_dept_id);

COMMENT ON TABLE biz_warehouse IS '仓库管理';
COMMENT ON COLUMN biz_warehouse.id IS '主键（Snowflake）';
COMMENT ON COLUMN biz_warehouse.tenant_id IS '租户 ID（v1 默认 0）';
COMMENT ON COLUMN biz_warehouse.code IS '仓库编码（租户内唯一）';
COMMENT ON COLUMN biz_warehouse.name IS '仓库名称';
COMMENT ON COLUMN biz_warehouse.address IS '仓库地址';
COMMENT ON COLUMN biz_warehouse.contact_name IS '联系人';
COMMENT ON COLUMN biz_warehouse.contact_phone IS '联系电话';
COMMENT ON COLUMN biz_warehouse.status IS '状态：0=停用 1=启用';
COMMENT ON COLUMN biz_warehouse.remark IS '备注';
COMMENT ON COLUMN biz_warehouse.owner_dept_id IS '所属部门 ID（数据权限）';
COMMENT ON COLUMN biz_warehouse.version IS '乐观锁版本号';
COMMENT ON COLUMN biz_warehouse.created_by IS '创建人 ID';
COMMENT ON COLUMN biz_warehouse.created_at IS '创建时间';
COMMENT ON COLUMN biz_warehouse.updated_by IS '最后修改人 ID';
COMMENT ON COLUMN biz_warehouse.updated_at IS '最后修改时间';

-- 菜单：顶级目录「仓库管理」+ 子菜单「仓库列表」
-- 壳层 HeaderTab 只切模块，侧栏靠子菜单跳转（与「系统管理 / 试卷管理」同一模式）
INSERT INTO mb_iam_menu (
    id, tenant_id, parent_id, name, permission_code, menu_type, icon, sort_order, visible,
    created_by, created_at, updated_by, updated_at, version
) VALUES (
    200, 0, NULL, '仓库管理', NULL, 'DIRECTORY', 'warehouse', 3, true,
    0, CURRENT_TIMESTAMP, 0, CURRENT_TIMESTAMP, 0
) ON CONFLICT (id) DO NOTHING;

INSERT INTO mb_iam_menu (
    id, tenant_id, parent_id, name, permission_code, menu_type, icon, sort_order, visible,
    created_by, created_at, updated_by, updated_at, version
) VALUES (
    201, 0, 200, '仓库列表', 'warehouse:warehouse:list', 'MENU', 'warehouse', 1, true,
    0, CURRENT_TIMESTAMP, 0, CURRENT_TIMESTAMP, 0
) ON CONFLICT (id) DO NOTHING;

INSERT INTO mb_iam_role_menu (role_id, menu_id)
VALUES (1, 200), (1, 201)
ON CONFLICT (role_id, menu_id) DO NOTHING;
