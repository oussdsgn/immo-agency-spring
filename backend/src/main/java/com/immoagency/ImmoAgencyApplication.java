package com.immoagency;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Point d’entrée de l’API IMMO Agency. */
@SpringBootApplication
@org.springframework.scheduling.annotation.EnableScheduling
public class ImmoAgencyApplication {

    public static void main(String[] args) {
        SpringApplication.run(ImmoAgencyApplication.class, args);
    }
}
