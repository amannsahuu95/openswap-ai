package com.openswap.backend.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * Chooses the database at runtime:
 * - When a PostgreSQL {@code DATABASE_URL} is present (Render, Railway, Heroku, Fly.io, etc.),
 *   connect to PostgreSQL using that URL.
 * - Otherwise fall back to the local H2 in-memory database configured in application.properties.
 */
@Configuration
public class DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    @Bean
    @Primary
    public DataSource dataSource(
            Environment environment,
            @Value("${spring.datasource.url:jdbc:h2:mem:openswapdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE}") String localUrl,
            @Value("${spring.datasource.username:sa}") String localUsername,
            @Value("${spring.datasource.password:}") String localPassword
    ) {
        String databaseUrl = firstNonBlank(
                environment.getProperty("DATABASE_URL"),
                System.getenv("DATABASE_URL"),
                environment.getProperty("SPRING_DATASOURCE_URL")
        );

        if (databaseUrl != null && isPostgresUrl(databaseUrl)) {
            try {
                PostgresSettings settings = parsePostgresUrl(databaseUrl);
                HikariConfig config = new HikariConfig();
                config.setJdbcUrl(settings.jdbcUrl());
                config.setDriverClassName("org.postgresql.Driver");
                config.setUsername(firstNonBlank(settings.username(),
                        environment.getProperty("DB_USER"),
                        environment.getProperty("PGUSER"),
                        "postgres"));
                config.setPassword(firstNonBlank(settings.password(),
                        environment.getProperty("DB_PASSWORD"),
                        environment.getProperty("PGPASSWORD"),
                        ""));
                config.setMaximumPoolSize(5);
                config.setMinimumIdle(1);
                config.setPoolName("openswap-postgres");
                config.setConnectionTimeout(15000);
                log.info("DATABASE_URL detected — using production PostgreSQL database at {}", settings.safeUrl());
                return new HikariDataSource(config);
            } catch (Exception ex) {
                log.warn("Could not configure PostgreSQL from DATABASE_URL ({}); falling back to local H2.",
                        ex.getMessage());
            }
        }

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(localUrl);
        config.setDriverClassName("org.h2.Driver");
        config.setUsername(localUsername);
        config.setPassword(localPassword);
        config.setMaximumPoolSize(5);
        config.setPoolName("openswap-h2");
        log.info("DATABASE_URL not set — using local H2 in-memory database.");
        return new HikariDataSource(config);
    }

    static boolean isPostgresUrl(String url) {
        String lower = url.trim().toLowerCase();
        return lower.startsWith("postgres://")
                || lower.startsWith("postgresql://")
                || lower.startsWith("jdbc:postgresql://");
    }

    static PostgresSettings parsePostgresUrl(String rawUrl) {
        String url = rawUrl.trim();

        if (url.toLowerCase().startsWith("jdbc:postgresql://")) {
            return new PostgresSettings(url, null, null, maskJdbcUrl(url));
        }

        URI uri = URI.create(url);
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL is missing a host");
        }
        int port = uri.getPort() > 0 ? uri.getPort() : 5432;
        String path = uri.getPath() == null ? "" : uri.getPath().replaceFirst("^/+", "");
        String query = uri.getQuery();

        String username = null;
        String password = null;
        String userInfo = uri.getUserInfo();
        if (userInfo != null && !userInfo.isBlank()) {
            String[] parts = userInfo.split(":", 2);
            username = decode(parts[0]);
            if (parts.length > 1) {
                password = decode(parts[1]);
            }
        }

        StringBuilder jdbcUrl = new StringBuilder("jdbc:postgresql://")
                .append(host)
                .append(':')
                .append(port)
                .append('/')
                .append(path);
        if (query != null && !query.isBlank()) {
            jdbcUrl.append('?').append(query);
        }

        return new PostgresSettings(jdbcUrl.toString(), username, password,
                "jdbc:postgresql://" + host + ":" + port + "/" + path);
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private static String maskJdbcUrl(String jdbcUrl) {
        return jdbcUrl.replaceAll("(?i)(password=)[^&]*", "$1***");
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }

    record PostgresSettings(String jdbcUrl, String username, String password, String safeUrl) {
    }
}
