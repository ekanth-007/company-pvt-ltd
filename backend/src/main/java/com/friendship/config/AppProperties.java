package com.friendship.config;

import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Cookie cookie = new Cookie();
    private Cors cors = new Cors();
    private Mail mail = new Mail();
    private Storage storage = new Storage();
    private RateLimit rateLimit = new RateLimit();
    private Bootstrap bootstrap = new Bootstrap();

    @Getter
    @Setter
    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 900_000L;
        private long refreshExpirationMs = 604_800_000L;
    }

    @Getter
    @Setter
    public static class Cookie {
        private boolean secure = false;
        private String sameSite = "Lax";
        private String accessName = "friendship_access";
        private String refreshName = "friendship_refresh";
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:5173", "http://127.0.0.1:5173");
    }

    @Getter
    @Setter
    public static class Mail {
        private String from = "no-reply@friendship.local";
        private String frontendBaseUrl = "http://localhost:5173";
    }

    @Getter
    @Setter
    public static class Storage {
        private String documentsDir = "./storage/documents";
    }

    @Getter
    @Setter
    public static class RateLimit {
        private int authRequestsPerMinute = 20;
        private int publicEnquiryPerMinute = 10;
        private int paymentRequestsPerMinute = 30;
    }

    @Getter
    @Setter
    public static class Bootstrap {
        private String superAdminEmail;
        private String superAdminPassword;
        private String superAdminName = "Platform Super Admin";
    }
}
