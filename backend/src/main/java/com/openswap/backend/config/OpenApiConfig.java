package com.openswap.backend.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openSwapOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("OpenSwap AI API")
                .description("REST API for OpenSwap AI — a directory of free, open-source alternatives to paid AI tools, plus an AI-powered swap assistant.")
                .version("1.0.0"));
    }
}
