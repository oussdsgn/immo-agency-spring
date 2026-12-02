package com.immoagency.repository;

import com.immoagency.entity.ReportPhoto;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportPhotoRepository extends JpaRepository<ReportPhoto, UUID> {}
