package com.immoagency.repository;

import com.immoagency.entity.ResidencePhoto;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidencePhotoRepository extends JpaRepository<ResidencePhoto, UUID> {}
