package com.immoagency.config;

import com.immoagency.security.SuspendedAgencyInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final SuspendedAgencyInterceptor suspended;

    public WebConfig(SuspendedAgencyInterceptor suspended) {
        this.suspended = suspended;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(suspended).addPathPatterns("/api/agency/**", "/api/stream");
    }
}
