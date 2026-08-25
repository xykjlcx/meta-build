package com.metabuild.admin.warehouse;

import com.metabuild.admin.BaseIntegrationTest;
import com.metabuild.business.warehouse.api.cmd.WarehouseCreateCmd;
import com.metabuild.business.warehouse.api.cmd.WarehouseUpdateCmd;
import com.metabuild.business.warehouse.api.qry.WarehouseQry;
import com.metabuild.business.warehouse.api.vo.WarehouseDetailVo;
import com.metabuild.business.warehouse.api.vo.WarehouseVo;
import com.metabuild.business.warehouse.domain.warehouse.WarehouseService;
import com.metabuild.common.dto.PageQuery;
import com.metabuild.common.dto.PageResult;
import com.metabuild.common.exception.BusinessException;
import com.metabuild.common.exception.ConflictException;
import com.metabuild.common.exception.NotFoundException;
import com.metabuild.common.security.CurrentUser;
import com.metabuild.common.security.DataScopeType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.jooq.DSLContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.Set;

import static com.metabuild.schema.tables.BizWarehouse.BIZ_WAREHOUSE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

/**
 * 仓库模块集成测试：覆盖 CRUD、编码唯一、乐观锁、状态校验、关键词筛选、数据权限隔离。
 */
class WarehouseServiceIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private CurrentUser currentUser;

    @Autowired
    private WarehouseService warehouseService;

    @Autowired
    private DSLContext dsl;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private static final Long ADMIN_USER_ID = 91001L;
    private static final Long OTHER_DEPT_USER_ID = 91003L;
    private static final Long DEPT_A = 9101L;
    private static final Long DEPT_B = 9102L;

    @BeforeEach
    void setup() {
        mockAsAdmin();
        insertTestDept(DEPT_A, "仓库测试部门A");
        insertTestDept(DEPT_B, "仓库测试部门B");
        insertTestUser(ADMIN_USER_ID, "wh_admin", DEPT_A);
        insertTestUser(OTHER_DEPT_USER_ID, "wh_other_dept", DEPT_B);
    }

    @Test
    void create_returnsEnabled_andPersists() {
        WarehouseDetailVo created = warehouseService.create(
            new WarehouseCreateCmd("WH-EAST", "华东仓", "上海市浦东新区", "张三", "13800000001", "主仓")
        );

        assertThat(created.id()).isNotNull();
        assertThat(created.code()).isEqualTo("WH-EAST");
        assertThat(created.name()).isEqualTo("华东仓");
        assertThat(created.address()).isEqualTo("上海市浦东新区");
        assertThat(created.contactName()).isEqualTo("张三");
        assertThat(created.contactPhone()).isEqualTo("13800000001");
        assertThat(created.remark()).isEqualTo("主仓");
        assertThat(created.status()).isEqualTo((short) 1);
        assertThat(created.version()).isEqualTo(0);

        WarehouseDetailVo fetched = warehouseService.detail(created.id());
        assertThat(fetched.name()).isEqualTo("华东仓");
    }

    @Test
    void create_duplicateCode_throws() {
        warehouseService.create(new WarehouseCreateCmd("WH-DUP", "一号仓", null, null, null, null));

        assertThatThrownBy(() -> warehouseService.create(
            new WarehouseCreateCmd("WH-DUP", "二号仓", null, null, null, null)
        )).isInstanceOf(ConflictException.class);
    }

    @Test
    void detail_notFound_throws() {
        assertThatThrownBy(() -> warehouseService.detail(7777777L))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void update_optimisticLockConflict_throws() {
        WarehouseDetailVo created = warehouseService.create(
            new WarehouseCreateCmd("WH-A", "仓库A", null, null, null, null)
        );

        assertThatThrownBy(() -> warehouseService.update(created.id(),
            new WarehouseUpdateCmd("WH-A", "仓库A改", null, null, null, null, null, created.version() + 99)))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_invalidStatus_throws() {
        WarehouseDetailVo created = warehouseService.create(
            new WarehouseCreateCmd("WH-B", "仓库B", null, null, null, null)
        );

        assertThatThrownBy(() -> warehouseService.update(created.id(),
            new WarehouseUpdateCmd("WH-B", "仓库B", null, null, null, null, (short) 99, created.version())))
            .isInstanceOf(BusinessException.class);
    }

    @Test
    void update_changesStatusAndName() {
        WarehouseDetailVo created = warehouseService.create(
            new WarehouseCreateCmd("WH-C", "仓库C", "旧地址", null, null, "desc")
        );

        WarehouseDetailVo updated = warehouseService.update(created.id(),
            new WarehouseUpdateCmd("WH-C2", "仓库C-已停用", "新地址", "李四", "13900000002", "desc2",
                (short) 0, created.version()));

        assertThat(updated.code()).isEqualTo("WH-C2");
        assertThat(updated.name()).isEqualTo("仓库C-已停用");
        assertThat(updated.address()).isEqualTo("新地址");
        assertThat(updated.contactName()).isEqualTo("李四");
        assertThat(updated.status()).isEqualTo((short) 0);
        assertThat(updated.version()).isEqualTo(created.version() + 1);
    }

    @Test
    void update_duplicateCode_throws() {
        warehouseService.create(new WarehouseCreateCmd("WH-KEEP", "保留仓", null, null, null, null));
        WarehouseDetailVo other = warehouseService.create(
            new WarehouseCreateCmd("WH-OTHER", "另一仓", null, null, null, null)
        );

        assertThatThrownBy(() -> warehouseService.update(other.id(),
            new WarehouseUpdateCmd("WH-KEEP", "另一仓", null, null, null, null, null, other.version())))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void delete_removesWarehouse() {
        WarehouseDetailVo created = warehouseService.create(
            new WarehouseCreateCmd("WH-DEL", "待删仓库", null, null, null, null)
        );

        warehouseService.delete(created.id());

        assertThatThrownBy(() -> warehouseService.detail(created.id()))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void delete_notFound_throws() {
        assertThatThrownBy(() -> warehouseService.delete(8888888L))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void list_filtersByKeywordAndStatus() {
        warehouseService.create(new WarehouseCreateCmd("WH-NORTH", "华北仓", null, null, null, null));
        WarehouseDetailVo south = warehouseService.create(
            new WarehouseCreateCmd("WH-SOUTH", "华南仓", null, null, null, null)
        );
        warehouseService.update(south.id(),
            new WarehouseUpdateCmd("WH-SOUTH", "华南仓", null, null, null, null, (short) 0, south.version()));

        PageResult<WarehouseVo> byName = warehouseService.list(
            new WarehouseQry(null, "华北"), PageQuery.normalized(1, 20, null)
        );
        assertThat(byName.content()).extracting(WarehouseVo::code).containsExactly("WH-NORTH");

        PageResult<WarehouseVo> byCode = warehouseService.list(
            new WarehouseQry(null, "SOUTH"), PageQuery.normalized(1, 20, null)
        );
        assertThat(byCode.content()).extracting(WarehouseVo::code).containsExactly("WH-SOUTH");

        PageResult<WarehouseVo> disabled = warehouseService.list(
            new WarehouseQry((short) 0, null), PageQuery.normalized(1, 20, null)
        );
        assertThat(disabled.content()).extracting(WarehouseVo::code).contains("WH-SOUTH");
        assertThat(disabled.content()).extracting(WarehouseVo::code).doesNotContain("WH-NORTH");
    }

    @Test
    void dataScopeIsolation_otherDeptCannotSee() {
        Long warehouseA = 981001L;
        Long warehouseB = 981002L;
        insertWarehouse(warehouseA, "WH-DEPT-A", "部门A仓库", DEPT_A);
        insertWarehouse(warehouseB, "WH-DEPT-B", "部门B仓库", DEPT_B);

        mockAsUserWithDataScope(OTHER_DEPT_USER_ID, "wh_other_dept", DEPT_B,
            DataScopeType.OWN_DEPT, Set.of(DEPT_B));

        var visibleIds = dsl.selectFrom(BIZ_WAREHOUSE)
            .where(BIZ_WAREHOUSE.ID.in(warehouseA, warehouseB))
            .fetch()
            .map(r -> r.get(BIZ_WAREHOUSE.ID));

        assertThat(visibleIds).contains(warehouseB);
        assertThat(visibleIds).doesNotContain(warehouseA);
    }

    private void mockAsAdmin() {
        when(currentUser.isAuthenticated()).thenReturn(true);
        when(currentUser.isAdmin()).thenReturn(true);
        when(currentUser.userId()).thenReturn(ADMIN_USER_ID);
        when(currentUser.username()).thenReturn("wh_admin");
        when(currentUser.deptId()).thenReturn(DEPT_A);
        when(currentUser.tenantId()).thenReturn(null);
        when(currentUser.userIdOrSystem()).thenReturn(ADMIN_USER_ID);
        when(currentUser.permissions()).thenReturn(Set.of());
        when(currentUser.dataScopeType()).thenReturn(DataScopeType.ALL);
        when(currentUser.dataScopeDeptIds()).thenReturn(Set.of());
    }

    private void mockAsUserWithDataScope(Long userId, String username, Long deptId,
                                         DataScopeType scopeType, Set<Long> scopeDeptIds) {
        when(currentUser.isAuthenticated()).thenReturn(true);
        when(currentUser.isAdmin()).thenReturn(false);
        when(currentUser.userId()).thenReturn(userId);
        when(currentUser.username()).thenReturn(username);
        when(currentUser.deptId()).thenReturn(deptId);
        when(currentUser.tenantId()).thenReturn(null);
        when(currentUser.userIdOrSystem()).thenReturn(userId);
        when(currentUser.permissions()).thenReturn(Set.of());
        when(currentUser.dataScopeType()).thenReturn(scopeType);
        when(currentUser.dataScopeDeptIds()).thenReturn(scopeDeptIds);
    }

    private void insertWarehouse(Long id, String code, String name, Long ownerDeptId) {
        jdbcTemplate.update("""
            INSERT INTO biz_warehouse
              (id, tenant_id, code, name, address, contact_name, contact_phone, status, remark,
               owner_dept_id, version, created_by, created_at, updated_by, updated_at)
            VALUES (?, 0, ?, ?, NULL, NULL, NULL, 1, NULL, ?, 0, ?, NOW(), ?, NOW())
            ON CONFLICT (id) DO NOTHING
            """, id, code, name, ownerDeptId, ADMIN_USER_ID, ADMIN_USER_ID);
    }

    private void insertTestDept(Long id, String name) {
        jdbcTemplate.update("""
            INSERT INTO mb_iam_dept
              (id, tenant_id, parent_id, name, sort_order, status, owner_dept_id,
               created_by, created_at, updated_by, updated_at, version)
            VALUES (?, 0, NULL, ?, 0, 1, 0, 0, NOW(), 0, NOW(), 0)
            ON CONFLICT (id) DO NOTHING
            """, id, name);
    }

    private void insertTestUser(Long id, String username, Long deptId) {
        jdbcTemplate.update("""
            INSERT INTO mb_iam_user
              (id, tenant_id, username, password_hash, dept_id, status, owner_dept_id,
               created_by, created_at, updated_by, updated_at, version, password_updated_at, must_change_password)
            VALUES (?, 0, ?, '$2a$12$placeholder', ?, 1, ?, ?, NOW(), ?, NOW(), 0, NOW(), false)
            ON CONFLICT (id) DO NOTHING
            """, id, username, deptId, deptId, id, id);
    }
}
