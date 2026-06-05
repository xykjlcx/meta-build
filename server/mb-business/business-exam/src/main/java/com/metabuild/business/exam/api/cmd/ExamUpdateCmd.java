package com.metabuild.business.exam.api.cmd;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * 更新试卷命令。
 *
 * @param name        试卷名称（必填）
 * @param description 试卷描述（可选）
 * @param fileId      关联 PDF 文件 ID（可选；null 表示清除关联）
 * @param status      状态（可选；null 表示保持当前状态。0=草稿 1=已发布 2=已归档）
 * @param version     乐观锁版本号（必填）
 */
public record ExamUpdateCmd(
    @NotBlank @Size(max = 200) String name,
    @Size(max = 1000) String description,
    Long fileId,
    Short status,
    @NotNull Integer version
) {}
