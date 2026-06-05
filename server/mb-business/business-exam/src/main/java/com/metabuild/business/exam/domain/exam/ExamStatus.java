package com.metabuild.business.exam.domain.exam;

/**
 * 试卷状态枚举。
 */
public enum ExamStatus {

    /** 草稿 */
    DRAFT(0),
    /** 已发布 */
    PUBLISHED(1),
    /** 已归档 */
    ARCHIVED(2);

    private final int code;

    ExamStatus(int code) {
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
        for (ExamStatus s : values()) {
            if (s.code == code) {
                return true;
            }
        }
        return false;
    }
}
