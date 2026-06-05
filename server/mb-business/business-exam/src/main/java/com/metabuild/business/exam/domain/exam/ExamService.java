package com.metabuild.business.exam.domain.exam;

import com.metabuild.business.exam.api.ExamErrorCodes;
import com.metabuild.business.exam.api.cmd.ExamCreateCmd;
import com.metabuild.business.exam.api.cmd.ExamUpdateCmd;
import com.metabuild.business.exam.api.qry.ExamQry;
import com.metabuild.business.exam.api.vo.ExamDetailVo;
import com.metabuild.business.exam.api.vo.ExamVo;
import com.metabuild.common.dto.PageQuery;
import com.metabuild.common.dto.PageResult;
import com.metabuild.common.exception.BusinessException;
import com.metabuild.common.exception.CommonErrorCodes;
import com.metabuild.common.exception.ConflictException;
import com.metabuild.common.exception.NotFoundException;
import com.metabuild.common.id.SnowflakeIdGenerator;
import com.metabuild.common.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 试卷领域服务。
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExamService {

    private final ExamRepository examRepository;
    private final CurrentUser currentUser;
    private final SnowflakeIdGenerator idGenerator;

    /**
     * 分页查询试卷列表。
     */
    public PageResult<ExamVo> list(ExamQry query, PageQuery pageQuery) {
        return examRepository.findPage(query, pageQuery);
    }

    /**
     * 查询试卷详情。
     */
    public ExamDetailVo detail(Long id) {
        return examRepository.findById(id)
            .orElseThrow(() -> new NotFoundException(ExamErrorCodes.NOT_FOUND, id));
    }

    /**
     * 创建试卷（草稿状态）。
     */
    @Transactional
    public ExamDetailVo create(ExamCreateCmd cmd) {
        Long userId = currentUser.userId();
        Long examId = idGenerator.nextId();

        examRepository.insert(
            examId, 0L, cmd.name(), cmd.description(),
            (short) ExamStatus.DRAFT.code(),
            cmd.fileId(),
            currentUser.deptId() != null ? currentUser.deptId() : 0L,
            userId
        );

        log.info("创建试卷: examId={}, name={}", examId, cmd.name());
        return detail(examId);
    }

    /**
     * 更新试卷（名称/描述/关联 PDF/状态，乐观锁）。
     */
    @Transactional
    public ExamDetailVo update(Long id, ExamUpdateCmd cmd) {
        var existing = examRepository.findSnapshotById(id)
            .orElseThrow(() -> new NotFoundException(ExamErrorCodes.NOT_FOUND, id));

        // status 为空表示保持原状态；非空则校验合法性
        short status = cmd.status() != null ? cmd.status() : existing.status();
        if (cmd.status() != null && !ExamStatus.isValid(cmd.status())) {
            throw new BusinessException(ExamErrorCodes.INVALID_STATUS);
        }

        int updated = examRepository.update(
            id, cmd.name(), cmd.description(), cmd.fileId(), status,
            cmd.version(), currentUser.userIdOrSystem()
        );

        if (updated == 0) {
            throw new ConflictException(CommonErrorCodes.CONCURRENT_MODIFICATION);
        }

        log.info("更新试卷: examId={}", id);
        return detail(id);
    }

    /**
     * 删除试卷（不级联删除底层 PDF 文件，文件由 platform-file 独立管理）。
     */
    @Transactional
    public void delete(Long id) {
        examRepository.findSnapshotById(id)
            .orElseThrow(() -> new NotFoundException(ExamErrorCodes.NOT_FOUND, id));
        examRepository.deleteById(id);
        log.info("删除试卷: examId={}", id);
    }
}
