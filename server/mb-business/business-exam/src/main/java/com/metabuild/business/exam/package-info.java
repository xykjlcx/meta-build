/**
 * 试卷管理业务模块。
 *
 * <p>形态：业务主数据（试卷）+ PDF 文件附件（软引用 platform-file 上传的 file_id）+ PDF 在线查看。
 * 作为 business-notice 之外的第二个 canonical reference，演示业务模块如何复用平台能力。
 *
 * <p>跨模块引用：
 * <ul>
 *   <li>file_id 软引用 mb_file_metadata（通过 mb-schema 生成的 MB_FILE_METADATA 表 LEFT JOIN 取文件名，
 *       不直接依赖 platform-file 的 Java 代码）</li>
 * </ul>
 *
 * <p>数据权限：试卷表 biz_exam 关联部门 owner_dept_id，由 {@code ExamDataScopeConfig} 注册到
 * DataScopeRegistry 保护。
 */
package com.metabuild.business.exam;
