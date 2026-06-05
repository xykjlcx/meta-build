package com.metabuild.business.exam.api.qry;

/**
 * 试卷查询参数。
 *
 * @param status  状态筛选（null=全部）
 * @param keyword 名称关键词（模糊匹配）
 */
public record ExamQry(
    Short status,
    String keyword
) {}
