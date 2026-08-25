package com.metabuild.business.warehouse.domain.warehouse;

/**
 * 仓库状态枚举。
 */
public enum WarehouseStatus {

    /** 停用 */
    DISABLED(0),
    /** 启用 */
    ENABLED(1);

    private final int code;

    WarehouseStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    /** 判断 code 是否为合法状态值。 */
    public static boolean isValid(Short code) {
        if (code == null) {
            return false;
        }
        for (WarehouseStatus s : values()) {
            if (s.code == code) {
                return true;
            }
        }
        return false;
    }
}
