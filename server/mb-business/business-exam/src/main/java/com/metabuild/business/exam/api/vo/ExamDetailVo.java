package com.metabuild.business.exam.api.vo;

import java.time.OffsetDateTime;

/**
 * 试卷详情视图 DTO。
 *
 * @param fileId   关联 PDF 文件 ID（null=无 PDF）
 * @param fileName 关联 PDF 原始文件名（LEFT JOIN mb_file_metadata 获取）
 * @param fileSize 关联 PDF 字节大小（LEFT JOIN mb_file_metadata 获取）
 */
public record ExamDetailVo(
    Long id,
    String name,
    String description,
    Short status,
    Long fileId,
    String fileName,
    Long fileSize,
    String createdByName,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt,
    Integer version
) {}
