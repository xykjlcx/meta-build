-- ===== 试卷主表 =====
CREATE TABLE biz_exam (
    id              BIGINT PRIMARY KEY,
    tenant_id       BIGINT NOT NULL DEFAULT 0,
    name            VARCHAR(200) NOT NULL,        -- 试卷名称
    description     VARCHAR(1000),                -- 试卷描述
    status          SMALLINT NOT NULL DEFAULT 0,  -- 0=草稿 1=已发布 2=已归档
    file_id         BIGINT,                       -- 关联试卷 PDF（mb_file_metadata.id，软引用，可空）
    owner_dept_id   BIGINT NOT NULL DEFAULT 0,    -- 数据权限字段
    version         INT NOT NULL DEFAULT 0,       -- 乐观锁
    created_by      BIGINT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by      BIGINT NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_exam_tenant_status ON biz_exam (tenant_id, status);
CREATE INDEX idx_exam_tenant_created ON biz_exam (tenant_id, created_at DESC);
CREATE INDEX idx_exam_tenant_dept ON biz_exam (tenant_id, owner_dept_id);
CREATE INDEX idx_exam_file ON biz_exam (file_id);

COMMENT ON TABLE biz_exam IS '试卷管理';
COMMENT ON COLUMN biz_exam.id IS '主键（Snowflake）';
COMMENT ON COLUMN biz_exam.tenant_id IS '租户 ID（v1 默认 0）';
COMMENT ON COLUMN biz_exam.name IS '试卷名称';
COMMENT ON COLUMN biz_exam.description IS '试卷描述';
COMMENT ON COLUMN biz_exam.status IS '状态：0=草稿 1=已发布 2=已归档';
COMMENT ON COLUMN biz_exam.file_id IS '关联试卷 PDF 文件 ID（mb_file_metadata.id，软引用，可空）';
COMMENT ON COLUMN biz_exam.owner_dept_id IS '所属部门 ID（数据权限）';
COMMENT ON COLUMN biz_exam.version IS '乐观锁版本号';
COMMENT ON COLUMN biz_exam.created_by IS '创建人 ID';
COMMENT ON COLUMN biz_exam.created_at IS '创建时间';
COMMENT ON COLUMN biz_exam.updated_by IS '最后修改人 ID';
COMMENT ON COLUMN biz_exam.updated_at IS '最后修改时间';
