/**
 * 仓库管理业务模块。
 *
 * <p>形态：仓库主数据 CRUD（编码 / 名称 / 地址 / 联系人 / 启停）。
 * 对齐 business-exam 的简单业务模块骨架，不引入库存、盘点等扩展能力。
 *
 * <p>数据权限：仓库表 {@code biz_warehouse} 关联部门 {@code owner_dept_id}，由
 * {@code WarehouseDataScopeConfig} 注册到 DataScopeRegistry 保护。
 */
package com.metabuild.business.warehouse;
