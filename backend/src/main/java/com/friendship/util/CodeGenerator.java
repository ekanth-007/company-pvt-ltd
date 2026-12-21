package com.friendship.util;

import java.security.SecureRandom;
import java.time.Year;
import java.util.concurrent.atomic.AtomicLong;

public final class CodeGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final AtomicLong SEQUENCE = new AtomicLong(System.currentTimeMillis() & 0xFFFFFL);

    private CodeGenerator() {
    }

    /**
     * Generates a concurrency-safe unique code combining an atomic counter and cryptographic random bits.
     */
    public static String nextPrefixedCode(String prefix, long sequenceHint) {
        long seq = Math.max(SEQUENCE.incrementAndGet(), Math.max(sequenceHint, 1L));
        int rand = RANDOM.nextInt(0x10000);
        return String.format("%s-%d-%X%04X", prefix, Year.now().getValue(), seq, rand);
    }
}
