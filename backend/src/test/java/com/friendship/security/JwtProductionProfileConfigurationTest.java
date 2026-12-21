package com.friendship.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.friendship.config.AppProperties;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.env.StandardEnvironment;

class JwtProductionProfileConfigurationTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withInitializer(context -> {
                context.getEnvironment()
                        .getPropertySources()
                        .remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
                try {
                    new YamlPropertySourceLoader()
                            .load("application-prod", new ClassPathResource("application-prod.yml"))
                            .forEach(context.getEnvironment().getPropertySources()::addFirst);
                } catch (IOException ex) {
                    throw new IllegalStateException("Could not load production configuration", ex);
                }
            })
            .withUserConfiguration(JwtConfiguration.class);

    @Test
    void productionProfileRejectsEmptyJwtSecret() {
        contextRunner.withPropertyValues("JWT_SECRET=").run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure())
                    .hasRootCauseInstanceOf(IllegalStateException.class)
                    .hasRootCauseMessage("app.jwt.secret must be configured");
        });
    }

    @Test
    void productionProfileAcceptsConfiguredJwtSecret() {
        contextRunner.withPropertyValues("JWT_SECRET=test-secret-with-at-least-32-characters")
                .run(context -> assertThat(context).hasNotFailed());
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(AppProperties.class)
    static class JwtConfiguration {

        @Bean
        JwtService jwtService(AppProperties appProperties) {
            return new JwtService(appProperties);
        }
    }
}
