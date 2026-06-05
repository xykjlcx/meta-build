package com.metabuild.admin.exam;

import com.metabuild.admin.BaseIntegrationTest;
import com.metabuild.business.exam.api.cmd.ExamCreateCmd;
import com.metabuild.business.exam.api.cmd.ExamUpdateCmd;
import com.metabuild.business.exam.api.qry.ExamQry;
import com.metabuild.business.exam.api.vo.ExamDetailVo;
import com.metabuild.business.exam.domain.exam.ExamService;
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

import java.util.List;
import java.util.Set;

import static com.metabuild.schema.tables.BizExam.BIZ_EXAM;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

/**
 * 试卷模块集成测试：覆盖 CRUD、乐观锁、状态校验、PDF 文件关联（LEFT JOIN）、数据权限隔离。
 *
 * <p>使用 @MockitoBean CurrentUser 精确控制当前用户身份与数据权限，直接调用 ExamService 验证业务逻辑。
 */
class ExamServiceIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private CurrentUser currentUser;

    @Autowired
    private ExamService examService;

    @Autowired
    private DSLContext dsl;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private static final Long ADMIN_USER_ID = 90001L;
    private static final Long OTHER_DEPT_USER_ID = 90003L;
    private static final Long DEPT_A = 9001L;
    private static final Long DEPT_B = 9002L;

    @BeforeEach
    void setup() {
        mockAsAdmin();
        insertTestDept(DEPT_A, "试卷测试部门A");
        insertTestDept(DEPT_B, "试卷测试部门B");
        insertTestUser(ADMIN_USER_ID, "exam_admin", DEPT_A);
        insertTestUser(OTHER_DEPT_USER_ID, "exam_other_dept", DEPT_B);
    }

    @Test
    void create_returnsDraft_andPersists() {
        ExamDetailVo created = examService.create(new ExamCreateCmd("高数期末试卷", "含概率论部分", null));

        assertThat(created.id()).isNotNull();
        assertThat(created.name()).isEqualTo("高数期末试卷");
        assertThat(created.status()).isEqualTo((short) 0); // 草稿
        assertThat(created.version()).isEqualTo(0);

        ExamDetailVo fetched = examService.detail(created.id());
        assertThat(fetched.description()).isEqualTo("含概率论部分");
    }

    @Test
    void detail_notFound_throws() {
        assertThatThrownBy(() -> examService.detail(7777777L))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void update_optimisticLockConflict_throws() {
        ExamDetailVo created = examService.create(new ExamCreateCmd("试卷A", null, null));

        // 携带过期版本号触发乐观锁冲突
        assertThatThrownBy(() -> examService.update(created.id(),
            new ExamUpdateCmd("试卷A改", null, null, null, created.version() + 99)))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_invalidStatus_throws() {
        ExamDetailVo created = examService.create(new ExamCreateCmd("试卷B", null, null));

        assertThatThrownBy(() -> examService.update(created.id(),
            new ExamUpdateCmd("试卷B", null, null, (short) 99, created.version())))
            .isInstanceOf(BusinessException.class);
    }

    @Test
    void update_changesStatusAndName() {
        ExamDetailVo created = examService.create(new ExamCreateCmd("试卷C", "desc", null));

        ExamDetailVo updated = examService.update(created.id(),
            new ExamUpdateCmd("试卷C-已发布", "desc2", null, (short) 1, created.version()));

        assertThat(updated.name()).isEqualTo("试卷C-已发布");
        assertThat(updated.status()).isEqualTo((short) 1);
        assertThat(updated.version()).isEqualTo(created.version() + 1);
    }

    @Test
    void delete_removesExam() {
        ExamDetailVo created = examService.create(new ExamCreateCmd("待删试卷", null, null));

        examService.delete(created.id());

        assertThatThrownBy(() -> examService.detail(created.id()))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void delete_notFound_throws() {
        assertThatThrownBy(() -> examService.delete(8888888L))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void create_withFileId_joinsFileName() {
        Long fileId = 95001L;
        insertFileMetadata(fileId, "试卷扫描件.pdf", 102400L, "application/pdf");

        ExamDetailVo created = examService.create(new ExamCreateCmd("带PDF试卷", null, fileId));

        ExamDetailVo fetched = examService.detail(created.id());
        assertThat(fetched.fileId()).isEqualTo(fileId);
        assertThat(fetched.fileName()).isEqualTo("试卷扫描件.pdf");
        assertThat(fetched.fileSize()).isEqualTo(102400L);
    }

    @Test
    void create_withNonexistentFileId_softReference_noError() {
        // fileId 软引用：不存在的文件 ID 不报错，LEFT JOIN 文件名为 null
        ExamDetailVo created = examService.create(new ExamCreateCmd("孤儿引用试卷", null, 99999999L));

        ExamDetailVo fetched = examService.detail(created.id());
        assertThat(fetched.fileId()).isEqualTo(99999999L);
        assertThat(fetched.fileName()).isNull();
    }

    @Test
    void dataScopeIsolation_otherDeptCannotSee() {
        Long examA = 980001L; // 部门A
        Long examB = 980002L; // 部门B
        insertExam(examA, "部门A试卷", DEPT_A);
        insertExam(examB, "部门B试卷", DEPT_B);

        // 切换到部门 B 用户，数据权限 OWN_DEPT
        mockAsUserWithDataScope(OTHER_DEPT_USER_ID, "exam_other_dept", DEPT_B,
            DataScopeType.OWN_DEPT, Set.of(DEPT_B));

        var visibleIds = dsl.selectFrom(BIZ_EXAM)
            .where(BIZ_EXAM.ID.in(examA, examB))
            .fetch()
            .map(r -> r.get(BIZ_EXAM.ID));

        // DataScopeExecuteListener 对 biz_exam 的 owner_dept_id 过滤生效（验证 ExamDataScopeConfig 注册）
        assertThat(visibleIds).contains(examB);
        assertThat(visibleIds).doesNotContain(examA);
    }

    // ───────── helpers ─────────

    private void mockAsAdmin() {
        when(currentUser.isAuthenticated()).thenReturn(true);
        when(currentUser.isAdmin()).thenReturn(true);
        when(currentUser.userId()).thenReturn(ADMIN_USER_ID);
        when(currentUser.username()).thenReturn("exam_admin");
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

    private void insertExam(Long id, String name, Long ownerDeptId) {
        jdbcTemplate.update("""
            INSERT INTO biz_exam
              (id, tenant_id, name, description, status, file_id, owner_dept_id, version,
               created_by, created_at, updated_by, updated_at)
            VALUES (?, 0, ?, NULL, 0, NULL, ?, 0, ?, NOW(), ?, NOW())
            ON CONFLICT (id) DO NOTHING
            """, id, name, ownerDeptId, ADMIN_USER_ID, ADMIN_USER_ID);
    }

    private void insertFileMetadata(Long id, String originalName, Long size, String contentType) {
        jdbcTemplate.update("""
            INSERT INTO mb_file_metadata
              (id, tenant_id, original_name, stored_name, file_path, file_size, content_type,
               uploader_id, owner_dept_id, version, created_by, created_at, updated_by, updated_at)
            VALUES (?, 0, ?, ?, ?, ?, ?, ?, 0, 0, ?, NOW(), ?, NOW())
            ON CONFLICT (id) DO NOTHING
            """, id, originalName, "stored_" + id, "ab/cd/" + id, size, contentType,
            ADMIN_USER_ID, ADMIN_USER_ID, ADMIN_USER_ID);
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
