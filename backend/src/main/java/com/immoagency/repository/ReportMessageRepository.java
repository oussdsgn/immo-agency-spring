package com.immoagency.repository;

import com.immoagency.entity.ReportMessage;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportMessageRepository extends JpaRepository<ReportMessage, UUID> {}
