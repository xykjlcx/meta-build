package com.metabuild.business.exam.web;

import com.metabuild.infra.web.pagination.PageRequestDto;

/**
 * 试卷列表请求 DTO（HTTP 边界，绑定 query string）。
 */
public class ExamListRequestDto extends PageRequestDto {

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
