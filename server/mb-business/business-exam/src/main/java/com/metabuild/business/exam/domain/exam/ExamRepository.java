package com.metabuild.business.exam.domain.exam;

import com.metabuild.business.exam.api.qry.ExamQry;
import com.metabuild.business.exam.api.vo.ExamDetailVo;
import com.metabuild.business.exam.api.vo.ExamVo;
import com.metabuild.common.dto.PageQuery;
import com.metabuild.common.dto.PageResult;
import com.metabuild.infra.jooq.query.SortParser;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.metabuild.schema.tables.BizExam.BIZ_EXAM;
import static com.metabuild.schema.tables.MbFileMetadata.MB_FILE_METADATA;
import static com.metabuild.schema.tables.MbIamUser.MB_IAM_USER;

/**
 * 试卷数据访问层。
 *
 * <p>所有 jOOQ 查询封装在此处，对 Service 层只暴露 DTO，不泄漏 jOOQ 类型。
 * file 文件名/大小通过 LEFT JOIN mb_file_metadata 获取（软引用，文件不存在则为 null）。
 */
@Repository
@RequiredArgsConstructor
public class ExamRepository {

    private final DSLContext dsl;
    private final Clock clock;

    /**
     * 分页查询试卷列表。
     */
    public PageResult<ExamVo> findPage(ExamQry query, PageQuery pageQuery) {
        List<Condition> conditions = buildConditions(query);

        var sortFields = SortParser.builder()
            .forTable(BIZ_EXAM)
            .allow("name", BIZ_EXAM.NAME)
            .allow("status", BIZ_EXAM.STATUS)
            .allow("createdAt", BIZ_EXAM.CREATED_AT)
            .allow("updatedAt", BIZ_EXAM.UPDATED_AT)
            .defaultSort(BIZ_EXAM.CREATED_AT.desc())
            .parse(pageQuery.sort());

        long total = dsl.selectCount()
            .from(BIZ_EXAM)
            .where(conditions)
            .fetchOne(0, long.class);

        List<ExamVo> content = dsl.select(
                BIZ_EXAM.ID,
                BIZ_EXAM.NAME,
                BIZ_EXAM.DESCRIPTION,
                BIZ_EXAM.STATUS,
                BIZ_EXAM.FILE_ID,
                MB_FILE_METADATA.ORIGINAL_NAME.as("file_name"),
                MB_IAM_USER.NICKNAME.as("created_by_name"),
                BIZ_EXAM.CREATED_AT,
                BIZ_EXAM.UPDATED_AT,
                BIZ_EXAM.VERSION
            )
            .from(BIZ_EXAM)
            .leftJoin(MB_FILE_METADATA).on(BIZ_EXAM.FILE_ID.eq(MB_FILE_METADATA.ID))
            .leftJoin(MB_IAM_USER).on(BIZ_EXAM.CREATED_BY.eq(MB_IAM_USER.ID))
            .where(conditions)
            .orderBy(sortFields)
            .limit(pageQuery.size())
            .offset(pageQuery.offset())
            .fetch()
            .map(r -> new ExamVo(
                r.get(BIZ_EXAM.ID),
                r.get(BIZ_EXAM.NAME),
                r.get(BIZ_EXAM.DESCRIPTION),
                r.get(BIZ_EXAM.STATUS),
                r.get(BIZ_EXAM.FILE_ID),
                r.get("file_name", String.class),
                r.get("created_by_name", String.class),
                r.get(BIZ_EXAM.CREATED_AT),
                r.get(BIZ_EXAM.UPDATED_AT),
                r.get(BIZ_EXAM.VERSION)
            ));

        int totalPages = total == 0 ? 0 : (int) Math.ceil((double) total / pageQuery.size());
        return new PageResult<>(content, total, totalPages, pageQuery.page(), pageQuery.size());
    }

    /**
     * 根据 ID 查询试卷详情（LEFT JOIN 文件元数据 + 创建人）。
     */
    public Optional<ExamDetailVo> findById(Long id) {
        return dsl.select(
                BIZ_EXAM.ID,
                BIZ_EXAM.NAME,
                BIZ_EXAM.DESCRIPTION,
                BIZ_EXAM.STATUS,
                BIZ_EXAM.FILE_ID,
                MB_FILE_METADATA.ORIGINAL_NAME.as("file_name"),
                MB_FILE_METADATA.FILE_SIZE.as("file_size"),
                MB_IAM_USER.NICKNAME.as("created_by_name"),
                BIZ_EXAM.CREATED_AT,
                BIZ_EXAM.UPDATED_AT,
                BIZ_EXAM.VERSION
            )
            .from(BIZ_EXAM)
            .leftJoin(MB_FILE_METADATA).on(BIZ_EXAM.FILE_ID.eq(MB_FILE_METADATA.ID))
            .leftJoin(MB_IAM_USER).on(BIZ_EXAM.CREATED_BY.eq(MB_IAM_USER.ID))
            .where(BIZ_EXAM.ID.eq(id))
            .fetchOptional(r -> new ExamDetailVo(
                r.get(BIZ_EXAM.ID),
                r.get(BIZ_EXAM.NAME),
                r.get(BIZ_EXAM.DESCRIPTION),
                r.get(BIZ_EXAM.STATUS),
                r.get(BIZ_EXAM.FILE_ID),
                r.get("file_name", String.class),
                r.get("file_size", Long.class),
                r.get("created_by_name", String.class),
                r.get(BIZ_EXAM.CREATED_AT),
                r.get(BIZ_EXAM.UPDATED_AT),
                r.get(BIZ_EXAM.VERSION)
            ));
    }

    /**
     * 内部快照 DTO，用于 Service 层做状态校验/乐观锁，不暴露 jOOQ Record。
     */
    public record ExamSnapshot(Long id, Short status, Integer version) {}

    /**
     * 根据 ID 查询试卷快照（内部使用）。
     */
    public Optional<ExamSnapshot> findSnapshotById(Long id) {
        return dsl.select(BIZ_EXAM.ID, BIZ_EXAM.STATUS, BIZ_EXAM.VERSION)
            .from(BIZ_EXAM)
            .where(BIZ_EXAM.ID.eq(id))
            .fetchOptional(r -> new ExamSnapshot(
                r.get(BIZ_EXAM.ID), r.get(BIZ_EXAM.STATUS), r.get(BIZ_EXAM.VERSION)
            ));
    }

    /**
     * 插入试卷。
     */
    public void insert(Long id, Long tenantId, String name, String description, short status,
                       Long fileId, Long ownerDeptId, Long createdBy) {
        dsl.insertInto(BIZ_EXAM)
            .set(BIZ_EXAM.ID, id)
            .set(BIZ_EXAM.TENANT_ID, tenantId)
            .set(BIZ_EXAM.NAME, name)
            .set(BIZ_EXAM.DESCRIPTION, description)
            .set(BIZ_EXAM.STATUS, status)
            .set(BIZ_EXAM.FILE_ID, fileId)
            .set(BIZ_EXAM.OWNER_DEPT_ID, ownerDeptId)
            .set(BIZ_EXAM.VERSION, 0)
            .set(BIZ_EXAM.CREATED_BY, createdBy)
            .set(BIZ_EXAM.UPDATED_BY, createdBy)
            .execute();
    }

    /**
     * 乐观锁更新试卷。
     *
     * @return 受影响行数（0 表示版本冲突）
     */
    public int update(Long id, String name, String description, Long fileId, short status,
                      Integer oldVersion, Long updatedBy) {
        return dsl.update(BIZ_EXAM)
            .set(BIZ_EXAM.NAME, name)
            .set(BIZ_EXAM.DESCRIPTION, description)
            .set(BIZ_EXAM.FILE_ID, fileId)
            .set(BIZ_EXAM.STATUS, status)
            .set(BIZ_EXAM.VERSION, BIZ_EXAM.VERSION.plus(1))
            .set(BIZ_EXAM.UPDATED_BY, updatedBy)
            .set(BIZ_EXAM.UPDATED_AT, OffsetDateTime.now(clock))
            .where(BIZ_EXAM.ID.eq(id))
            .and(BIZ_EXAM.VERSION.eq(oldVersion))
            .execute();
    }

    /**
     * 物理删除试卷。
     */
    public int deleteById(Long id) {
        return dsl.deleteFrom(BIZ_EXAM)
            .where(BIZ_EXAM.ID.eq(id))
            .execute();
    }

    private List<Condition> buildConditions(ExamQry query) {
        List<Condition> conditions = new ArrayList<>();
        if (query.status() != null) {
            conditions.add(BIZ_EXAM.STATUS.eq(query.status()));
        }
        if (query.keyword() != null && !query.keyword().isBlank()) {
            conditions.add(BIZ_EXAM.NAME.containsIgnoreCase(query.keyword()));
        }
        return conditions;
    }
}
