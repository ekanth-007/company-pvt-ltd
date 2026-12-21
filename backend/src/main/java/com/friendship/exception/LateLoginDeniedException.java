package com.friendship.exception;

import lombok.Getter;

@Getter
public class LateLoginDeniedException extends RuntimeException {

    private final String code;

    public LateLoginDeniedException(String code, String message) {
        super(message);
        this.code = code != null ? code : "LATE_LOGIN";
    }
}
