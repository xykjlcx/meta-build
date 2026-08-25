package com.metabuild.business.warehouse.config;

import com.metabuild.infra.jooq.datascope.DataScopeRegistry;
import org.springframework.context.annotation.Configuration;

/**
 * 仓库模块数据权限注册。
 *
 * <p>注册 biz_warehouse 为受保护表，由 jOOQ 层 DataScope 拦截器按 owner_dept_id 自动注入数据权限条件。
 * 漏注册 = 超权风险（README MUST 速查 #11）。
 */
@Configuration
public class WarehouseDataScopeConfig {

    public WarehouseDataScopeConfig(DataScopeRegistry registry) {
        registry.register("biz_warehouse", "owner_dept_id");
    }
}
