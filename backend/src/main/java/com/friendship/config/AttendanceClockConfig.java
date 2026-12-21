package com.friendship.config;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AttendanceClockConfig {

    private static final ZoneId DEFAULT_ZONE = ZoneId.of("Asia/Kolkata");

    @Bean
    public SwitchableClock attendanceClock(
            @Value("${app.attendance.fixed-clock-iso:}") String fixedClockIso
    ) {
        Clock base = (fixedClockIso != null && !fixedClockIso.isBlank())
                ? Clock.fixed(Instant.parse(fixedClockIso.trim()), DEFAULT_ZONE)
                : Clock.system(DEFAULT_ZONE);
        return new SwitchableClock(base);
    }

    /**
     * Injectable Clock defaulting to trusted server time in Asia/Kolkata; tests can fix/reset instants cleanly.
     */
    public static class SwitchableClock extends Clock {
        private volatile Clock delegate;

        public SwitchableClock(Clock delegate) {
            this.delegate = delegate;
        }

        public void useFixedInstant(Instant instant, ZoneId zoneId) {
            this.delegate = Clock.fixed(instant, zoneId != null ? zoneId : DEFAULT_ZONE);
        }

        public void useSystemClock(ZoneId zoneId) {
            this.delegate = Clock.system(zoneId != null ? zoneId : DEFAULT_ZONE);
        }

        public Clock getDelegate() {
            return delegate;
        }

        @Override
        public ZoneId getZone() {
            return delegate.getZone();
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return delegate.withZone(zone);
        }

        @Override
        public Instant instant() {
            return delegate.instant();
        }
    }
}
