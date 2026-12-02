package com.immoagency.service;

public interface MailService {
    void sendPasswordReset(String to, String fullName, String link);
}
