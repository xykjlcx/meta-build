package com.metabuild.business.warehouse.api.qry;

/**
 * 仓库查询参数。
 *
 * @param status  状态筛选（null=全部）
 * @param keyword 编码/名称关键词（模糊匹配）
 */
public record WarehouseQry(
    Short status,
    String keyword
) {}
