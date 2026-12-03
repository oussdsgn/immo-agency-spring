package com.immoagency.security;

import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Agence suspendue : ses agents n’ont plus accès à l’espace agence ni aux alertes en temps réel
 * (403 agency_suspended). Les résidents de ses immeubles et l’administrateur ne sont pas concernés.
 */
@Component
public class SuspendedAgencyInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser me && me.role() == Role.AGENT && me.agencySuspended()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "agency_suspended",
                    "L’accès de votre agence est suspendu. Contactez l’administrateur de la plateforme.");
        }
        return true;
    }
}
