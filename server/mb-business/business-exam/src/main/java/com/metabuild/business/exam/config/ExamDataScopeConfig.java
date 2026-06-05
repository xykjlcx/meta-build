package com.metabuild.business.exam.config;

import com.metabuild.infra.jooq.datascope.DataScopeRegistry;
import org.springframework.context.annotation.Configuration;

/**
 * 试卷模块数据权限注册。
 *
 * <p>注册 biz_exam 为受保护表，由 jOOQ 层 DataScope 拦截器按 owner_dept_id 自动注入数据权限条件。
 * 漏注册 = 超权风险（README MUST 速查 #11）。
 */
@Configuration
public class ExamDataScopeConfig {

    public ExamDataScopeConfig(DataScopeRegistry registry) {
        registry.register("biz_exam", "owner_dept_id");
    }
}
