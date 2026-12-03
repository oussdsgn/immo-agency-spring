package com.immoagency.controller;

import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.admin.AdminStatsDto;
import com.immoagency.dto.agency.RoleChangeRequest;
import com.immoagency.service.AdminService;
import com.immoagency.service.DemoDataService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Tableau de bord administrateur : chiffres clés, comptes, rôles et données de démonstration (ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService admin;
    private final DemoDataService demo;

    public AdminController(AdminService admin, DemoDataService demo) {
        this.admin = admin;
        this.demo = demo;
    }

    @GetMapping("/stats")
    public AdminStatsDto stats() {
        return admin.stats();
    }

    @GetMapping("/accounts")
    public List<AccountDto> accounts() {
        return admin.accounts();
    }

    @PatchMapping("/accounts/{id}/role")
    public AccountDto role(@PathVariable UUID id, @Valid @RequestBody RoleChangeRequest request) {
        return admin.changeRole(id, request.role());
    }

    @DeleteMapping("/accounts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        admin.deleteAccount(id);
    }

    @PostMapping("/demo-data")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void loadDemo() {
        demo.load();
    }
}
