package com.immoagency.repository;

import com.immoagency.entity.Report;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    @Query(value = "select nextval('report_number_seq')", nativeQuery = true)
    long nextNumber();

    @Query("select r from Report r join fetch r.unit u join fetch u.building b join fetch b.residence join fetch r.resident left join fetch r.assignee where u.id in :unitIds order by r.updatedAt desc")
    List<Report> findForUnits(@Param("unitIds") List<UUID> unitIds);

    @Query("select r from Report r join fetch r.unit u join fetch u.building b join fetch b.residence join fetch r.resident left join fetch r.assignee order by r.updatedAt desc")
    List<Report> findAllForAgency();

    boolean existsByUnitId(UUID unitId);

    @Query("select count(r) > 0 from Report r where r.unit.building.residence.id = :residenceId")
    boolean existsForResidence(@Param("residenceId") UUID residenceId);
}
