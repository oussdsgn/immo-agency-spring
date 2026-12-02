package com.immoagency.security;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

/**
 * Codes d’accès aux logements : 8 caractères tirés par un générateur cryptographique,
 * dans un alphabet sans caractères ambigus (ni 0/O ni 1/I), soit environ 10^12 possibilités.
 */
@Component
public class AccessCodeGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    public String next() {
        StringBuilder sb = new StringBuilder(8);
        for (int i = 0; i < 8; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
