package com.metabuild.business.exam.api.cmd;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 创建试卷命令。
 *
 * @param name        试卷名称（必填）
 * @param description 试卷描述（可选）
 * @param fileId      关联 PDF 文件 ID（可选，来自 platform-file 上传返回；为空表示暂无 PDF）
 */
public record ExamCreateCmd(
    @NotBlank @Size(max = 200) String name,
    @Size(max = 1000) String description,
    Long fileId
) {}
