package com.metabuild.business.exam.api.vo;

import java.time.OffsetDateTime;

/**
 * 试卷列表行视图 DTO。
 *
 * @param fileId   关联 PDF 文件 ID（null=无 PDF）
 * @param fileName 关联 PDF 原始文件名（LEFT JOIN mb_file_metadata 获取，null=无 PDF）
 */
public record ExamVo(
    Long id,
    String name,
    String description,
    Short status,
    Long fileId,
    String fileName,
    String createdByName,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt,
    Integer version
) {}
