package com.metabuild.business.exam.web;

import com.metabuild.business.exam.api.cmd.ExamCreateCmd;
import com.metabuild.business.exam.api.cmd.ExamUpdateCmd;
import com.metabuild.business.exam.api.qry.ExamQry;
import com.metabuild.business.exam.api.vo.ExamDetailVo;
import com.metabuild.business.exam.api.vo.ExamVo;
import com.metabuild.business.exam.domain.exam.ExamService;
import com.metabuild.common.dto.PageResult;
import com.metabuild.common.log.OperationLog;
import com.metabuild.infra.security.RequirePermission;
import com.metabuild.infra.web.pagination.PaginationPolicy;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/**
 * 试卷管理 Controller。
 */
@Slf4j
@Tag(name = "试卷管理", description = "试卷的 CRUD 与 PDF 关联")
@RestController
@RequestMapping("/api/v1/exams")
@RequiredArgsConstructor
public class ExamController {

    private final ExamService examService;
    private final PaginationPolicy paginationPolicy;

    @Operation(summary = "分页查询试卷列表")
    @GetMapping
    @RequirePermission("exam:exam:list")
    public PageResult<ExamVo> list(@ParameterObject ExamListRequestDto request) {
        var query = new ExamQry(request.getStatus(), request.getKeyword());
        return examService.list(query, paginationPolicy.normalize(request));
    }

    @Operation(summary = "查询试卷详情")
    @GetMapping("/{id}")
    @RequirePermission("exam:exam:detail")
    public ExamDetailVo detail(@Parameter(description = "试卷 ID") @PathVariable Long id) {
        return examService.detail(id);
    }

    @Operation(summary = "创建试卷")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @RequirePermission("exam:exam:create")
    @OperationLog(module = "exam", operation = "创建试卷")
    public ExamDetailVo create(@Valid @RequestBody ExamCreateCmd cmd) {
        return examService.create(cmd);
    }

    @Operation(summary = "更新试卷")
    @PutMapping("/{id}")
    @RequirePermission("exam:exam:update")
    @OperationLog(module = "exam", operation = "编辑试卷")
    public ExamDetailVo update(
        @Parameter(description = "试卷 ID") @PathVariable Long id,
        @Valid @RequestBody ExamUpdateCmd cmd
    ) {
        return examService.update(id, cmd);
    }

    @Operation(summary = "删除试卷")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @RequirePermission("exam:exam:delete")
    @OperationLog(module = "exam", operation = "删除试卷")
    public void delete(@Parameter(description = "试卷 ID") @PathVariable Long id) {
        examService.delete(id);
    }
}
