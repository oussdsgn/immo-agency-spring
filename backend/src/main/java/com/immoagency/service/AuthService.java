package com.immoagency.service;

import com.immoagency.dto.auth.*;

/** Comptes : inscription, connexion, premier administrateur, mot de passe oublié. */
public interface AuthService {
    AuthResponse registerResident(RegisterResidentRequest request);

    AuthResponse registerStaff(RegisterStaffRequest request);

    /** Agences proposées dans une demande d’accès agent (public). */
    java.util.List<com.immoagency.dto.auth.AgencyOptionDto> agencyOptions();

    AuthResponse login(LoginRequest request);

    UserDto me();

    /** Le premier compte agence devient administrateur, une seule fois. */
    boolean bootstrapAdmin();

    void requestPasswordReset(PasswordResetRequest request);

    void confirmPasswordReset(PasswordResetConfirm request);
}
