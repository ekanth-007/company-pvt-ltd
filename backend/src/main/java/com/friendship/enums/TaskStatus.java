package com.friendship.enums;

public enum TaskStatus {
    TODO,
    IN_PROGRESS,
    REVIEW,
    IN_REVIEW,
    TESTING,
    BLOCKED,
    ON_HOLD,
    REJECTED,
    COMPLETED,
    DONE;

    public boolean isCompleted() {
        return this == COMPLETED || this == DONE;
    }

    public boolean isReviewState() {
        return this == REVIEW || this == IN_REVIEW;
    }
}
