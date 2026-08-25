package com.metabuild.business.warehouse.web;

import com.metabuild.infra.web.pagination.PageRequestDto;

/**
 * 仓库列表请求 DTO（HTTP 边界，绑定 query string）。
 */
public class WarehouseListRequestDto extends PageRequestDto {

    private Short status;
    private String keyword;

    public Short getStatus() {
        return status;
    }

    public void setStatus(Short status) {
        this.status = status;
    }

    public String getKeyword() {
        return keyword;
    }

    public void setKeyword(String keyword) {
        this.keyword = keyword;
    }
}
