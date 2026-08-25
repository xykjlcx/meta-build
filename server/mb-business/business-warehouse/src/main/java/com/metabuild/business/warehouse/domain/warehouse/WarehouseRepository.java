package com.metabuild.business.warehouse.domain.warehouse;

import com.metabuild.business.warehouse.api.qry.WarehouseQry;
import com.metabuild.business.warehouse.api.vo.WarehouseDetailVo;
import com.metabuild.business.warehouse.api.vo.WarehouseVo;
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

import static com.metabuild.schema.tables.BizWarehouse.BIZ_WAREHOUSE;
import static com.metabuild.schema.tables.MbIamUser.MB_IAM_USER;
import static org.jooq.impl.DSL.noCondition;

/**
 * 仓库数据访问层。
 *
 * <p>所有 jOOQ 查询封装在此处，对 Service 层只暴露 DTO，不泄漏 jOOQ 类型。
 */
@Repository
@RequiredArgsConstructor
public class WarehouseRepository {

    private final DSLContext dsl;
    private final Clock clock;

    /**
     * 分页查询仓库列表。
     */
    public PageResult<WarehouseVo> findPage(WarehouseQry query, PageQuery pageQuery) {
        List<Condition> conditions = buildConditions(query);

        var sortFields = SortParser.builder()
            .forTable(BIZ_WAREHOUSE)
            .allow("code", BIZ_WAREHOUSE.CODE)
            .allow("name", BIZ_WAREHOUSE.NAME)
            .allow("status", BIZ_WAREHOUSE.STATUS)
            .allow("createdAt", BIZ_WAREHOUSE.CREATED_AT)
            .allow("updatedAt", BIZ_WAREHOUSE.UPDATED_AT)
            .defaultSort(BIZ_WAREHOUSE.CREATED_AT.desc())
            .parse(pageQuery.sort());

        long total = dsl.selectCount()
            .from(BIZ_WAREHOUSE)
            .where(conditions)
            .fetchOne(0, long.class);

        List<WarehouseVo> content = dsl.select(
                BIZ_WAREHOUSE.ID,
                BIZ_WAREHOUSE.CODE,
                BIZ_WAREHOUSE.NAME,
                BIZ_WAREHOUSE.ADDRESS,
                BIZ_WAREHOUSE.CONTACT_NAME,
                BIZ_WAREHOUSE.CONTACT_PHONE,
                BIZ_WAREHOUSE.STATUS,
                BIZ_WAREHOUSE.REMARK,
                MB_IAM_USER.NICKNAME.as("created_by_name"),
                BIZ_WAREHOUSE.CREATED_AT,
                BIZ_WAREHOUSE.UPDATED_AT,
                BIZ_WAREHOUSE.VERSION
            )
            .from(BIZ_WAREHOUSE)
            .leftJoin(MB_IAM_USER).on(BIZ_WAREHOUSE.CREATED_BY.eq(MB_IAM_USER.ID))
            .where(conditions)
            .orderBy(sortFields)
            .limit(pageQuery.size())
            .offset(pageQuery.offset())
            .fetch()
            .map(r -> new WarehouseVo(
                r.get(BIZ_WAREHOUSE.ID),
                r.get(BIZ_WAREHOUSE.CODE),
                r.get(BIZ_WAREHOUSE.NAME),
                r.get(BIZ_WAREHOUSE.ADDRESS),
                r.get(BIZ_WAREHOUSE.CONTACT_NAME),
                r.get(BIZ_WAREHOUSE.CONTACT_PHONE),
                r.get(BIZ_WAREHOUSE.STATUS),
                r.get(BIZ_WAREHOUSE.REMARK),
                r.get("created_by_name", String.class),
                r.get(BIZ_WAREHOUSE.CREATED_AT),
                r.get(BIZ_WAREHOUSE.UPDATED_AT),
                r.get(BIZ_WAREHOUSE.VERSION)
            ));

        int totalPages = total == 0 ? 0 : (int) Math.ceil((double) total / pageQuery.size());
        return new PageResult<>(content, total, totalPages, pageQuery.page(), pageQuery.size());
    }

    /**
     * 根据 ID 查询仓库详情。
     */
    public Optional<WarehouseDetailVo> findById(Long id) {
        return dsl.select(
                BIZ_WAREHOUSE.ID,
                BIZ_WAREHOUSE.CODE,
                BIZ_WAREHOUSE.NAME,
                BIZ_WAREHOUSE.ADDRESS,
                BIZ_WAREHOUSE.CONTACT_NAME,
                BIZ_WAREHOUSE.CONTACT_PHONE,
                BIZ_WAREHOUSE.STATUS,
                BIZ_WAREHOUSE.REMARK,
                MB_IAM_USER.NICKNAME.as("created_by_name"),
                BIZ_WAREHOUSE.CREATED_AT,
                BIZ_WAREHOUSE.UPDATED_AT,
                BIZ_WAREHOUSE.VERSION
            )
            .from(BIZ_WAREHOUSE)
            .leftJoin(MB_IAM_USER).on(BIZ_WAREHOUSE.CREATED_BY.eq(MB_IAM_USER.ID))
            .where(BIZ_WAREHOUSE.ID.eq(id))
            .fetchOptional(r -> new WarehouseDetailVo(
                r.get(BIZ_WAREHOUSE.ID),
                r.get(BIZ_WAREHOUSE.CODE),
                r.get(BIZ_WAREHOUSE.NAME),
                r.get(BIZ_WAREHOUSE.ADDRESS),
                r.get(BIZ_WAREHOUSE.CONTACT_NAME),
                r.get(BIZ_WAREHOUSE.CONTACT_PHONE),
                r.get(BIZ_WAREHOUSE.STATUS),
                r.get(BIZ_WAREHOUSE.REMARK),
                r.get("created_by_name", String.class),
                r.get(BIZ_WAREHOUSE.CREATED_AT),
                r.get(BIZ_WAREHOUSE.UPDATED_AT),
                r.get(BIZ_WAREHOUSE.VERSION)
            ));
    }

    /**
     * 内部快照 DTO，用于 Service 层做状态校验/乐观锁，不暴露 jOOQ Record。
     */
    public record WarehouseSnapshot(Long id, Short status, Integer version) {}

    /**
     * 根据 ID 查询仓库快照（内部使用）。
     */
    public Optional<WarehouseSnapshot> findSnapshotById(Long id) {
        return dsl.select(BIZ_WAREHOUSE.ID, BIZ_WAREHOUSE.STATUS, BIZ_WAREHOUSE.VERSION)
            .from(BIZ_WAREHOUSE)
            .where(BIZ_WAREHOUSE.ID.eq(id))
            .fetchOptional(r -> new WarehouseSnapshot(
                r.get(BIZ_WAREHOUSE.ID), r.get(BIZ_WAREHOUSE.STATUS), r.get(BIZ_WAREHOUSE.VERSION)
            ));
    }

    /**
     * 编码是否已存在（excludeId 用于更新时排除自身）。
     */
    public boolean existsByCode(String code, Long excludeId) {
        Condition condition = BIZ_WAREHOUSE.CODE.eq(code);
        if (excludeId != null) {
            condition = condition.and(BIZ_WAREHOUSE.ID.ne(excludeId));
        }
        return dsl.fetchExists(dsl.selectFrom(BIZ_WAREHOUSE).where(condition));
    }

    /**
     * 插入仓库。
     */
    public void insert(Long id, Long tenantId, String code, String name, String address,
                       String contactName, String contactPhone, short status, String remark,
                       Long ownerDeptId, Long createdBy) {
        dsl.insertInto(BIZ_WAREHOUSE)
            .set(BIZ_WAREHOUSE.ID, id)
            .set(BIZ_WAREHOUSE.TENANT_ID, tenantId)
            .set(BIZ_WAREHOUSE.CODE, code)
            .set(BIZ_WAREHOUSE.NAME, name)
            .set(BIZ_WAREHOUSE.ADDRESS, address)
            .set(BIZ_WAREHOUSE.CONTACT_NAME, contactName)
            .set(BIZ_WAREHOUSE.CONTACT_PHONE, contactPhone)
            .set(BIZ_WAREHOUSE.STATUS, status)
            .set(BIZ_WAREHOUSE.REMARK, remark)
            .set(BIZ_WAREHOUSE.OWNER_DEPT_ID, ownerDeptId)
            .set(BIZ_WAREHOUSE.VERSION, 0)
            .set(BIZ_WAREHOUSE.CREATED_BY, createdBy)
            .set(BIZ_WAREHOUSE.UPDATED_BY, createdBy)
            .execute();
    }

    /**
     * 乐观锁更新仓库。
     *
     * @return 受影响行数（0 表示版本冲突）
     */
    public int update(Long id, String code, String name, String address, String contactName,
                      String contactPhone, String remark, short status, Integer oldVersion,
                      Long updatedBy) {
        return dsl.update(BIZ_WAREHOUSE)
            .set(BIZ_WAREHOUSE.CODE, code)
            .set(BIZ_WAREHOUSE.NAME, name)
            .set(BIZ_WAREHOUSE.ADDRESS, address)
            .set(BIZ_WAREHOUSE.CONTACT_NAME, contactName)
            .set(BIZ_WAREHOUSE.CONTACT_PHONE, contactPhone)
            .set(BIZ_WAREHOUSE.REMARK, remark)
            .set(BIZ_WAREHOUSE.STATUS, status)
            .set(BIZ_WAREHOUSE.VERSION, BIZ_WAREHOUSE.VERSION.plus(1))
            .set(BIZ_WAREHOUSE.UPDATED_BY, updatedBy)
            .set(BIZ_WAREHOUSE.UPDATED_AT, OffsetDateTime.now(clock))
            .where(BIZ_WAREHOUSE.ID.eq(id))
            .and(BIZ_WAREHOUSE.VERSION.eq(oldVersion))
            .execute();
    }

    /**
     * 物理删除仓库。
     */
    public int deleteById(Long id) {
        return dsl.deleteFrom(BIZ_WAREHOUSE)
            .where(BIZ_WAREHOUSE.ID.eq(id))
            .execute();
    }

    private List<Condition> buildConditions(WarehouseQry query) {
        List<Condition> conditions = new ArrayList<>();
        conditions.add(noCondition());
        if (query.status() != null) {
            conditions.add(BIZ_WAREHOUSE.STATUS.eq(query.status()));
        }
        if (query.keyword() != null && !query.keyword().isBlank()) {
            String keyword = query.keyword().trim();
            conditions.add(
                BIZ_WAREHOUSE.CODE.containsIgnoreCase(keyword)
                    .or(BIZ_WAREHOUSE.NAME.containsIgnoreCase(keyword))
            );
        }
        return conditions;
    }
}
