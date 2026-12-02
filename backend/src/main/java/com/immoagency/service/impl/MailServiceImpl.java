package com.immoagency.service.impl;

import com.immoagency.service.MailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Envoi des e-mails (réinitialisation de mot de passe). Sans serveur SMTP configuré,
 * le lien n’est écrit dans les journaux que si app.mail.log-links=true (développement uniquement).
 */
@Service
public class MailServiceImpl implements MailService {

    private static final Logger log = LoggerFactory.getLogger(MailServiceImpl.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String host;
    private final String from;
    private final boolean logLinks;

    public MailServiceImpl(ObjectProvider<JavaMailSender> sender, @Value("${spring.mail.host:}") String host,
            @Value("${app.mail-from}") String from, @Value("${app.mail.log-links:false}") boolean logLinks) {
        this.sender = sender;
        this.host = host;
        this.from = from;
        this.logLinks = logLinks;
    }

    @Override
    public void sendPasswordReset(String to, String fullName, String link) {
        if (host == null || host.isBlank()) {
            if (logLinks) {
                log.info("[dev] Lien de réinitialisation pour {} : {}", to, link);
            } else {
                log.warn("Aucun serveur SMTP configuré (MAIL_HOST) : e-mail de réinitialisation non envoyé");
            }
            return;
        }
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(from);
        msg.setTo(to);
        msg.setSubject("IMMO Agency — réinitialisation du mot de passe");
        msg.setText("Bonjour " + fullName + ",\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n"
                + link + "\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.\n\nIMMO Agency");
        sender.getObject().send(msg);
    }
}
