package com.metabuild.business.warehouse.api.vo;

import java.time.OffsetDateTime;

/**
 * 仓库列表行视图 DTO。
 */
public record WarehouseVo(
    Long id,
    String code,
    String name,
    String address,
    String contactName,
    String contactPhone,
    Short status,
    String remark,
    String createdByName,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt,
    Integer version
) {}
