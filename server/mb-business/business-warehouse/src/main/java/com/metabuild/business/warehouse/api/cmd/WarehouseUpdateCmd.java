package com.metabuild.business.warehouse.api.cmd;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * 更新仓库命令。
 *
 * @param code         仓库编码（必填，租户内唯一）
 * @param name         仓库名称（必填）
 * @param address      仓库地址（可选）
 * @param contactName  联系人（可选）
 * @param contactPhone 联系电话（可选）
 * @param remark       备注（可选）
 * @param status       状态（可选；null 表示保持当前状态。0=停用 1=启用）
 * @param version      乐观锁版本号（必填）
 */
public record WarehouseUpdateCmd(
    @NotBlank
    @Size(max = 64)
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "仓库编码仅允许字母、数字、下划线和连字符")
    String code,
    @NotBlank @Size(max = 200) String name,
    @Size(max = 500) String address,
    @Size(max = 64) String contactName,
    @Size(max = 32) String contactPhone,
    @Size(max = 1000) String remark,
    Short status,
    @NotNull Integer version
) {}
