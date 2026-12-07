package com.friendship.util;

import java.security.SecureRandom;
import java.time.Year;

public final class CodeGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();

    private CodeGenerator() {
    }

    public static String nextPrefixedCode(String prefix, long sequenceHint) {
        int suffix = 100 + RANDOM.nextInt(900);
        return String.format("%s-%d-%04d%03d", prefix, Year.now().getValue(), Math.max(sequenceHint, 1L), suffix);
    }
}
