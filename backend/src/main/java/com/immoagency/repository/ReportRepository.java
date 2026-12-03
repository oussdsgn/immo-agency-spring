package com.immoagency.repository;

import com.immoagency.entity.Report;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    @Query(value = "select nextval('report_number_seq')", nativeQuery = true)
    long nextNumber();

    @Query("select r from Report r join fetch r.unit u join fetch u.building b join fetch b.residence res join fetch res.agency join fetch r.resident left join fetch r.assignee where u.id in :unitIds order by r.updatedAt desc")
    List<Report> findForUnits(@Param("unitIds") List<UUID> unitIds);

    @Query("select r from Report r join fetch r.unit u join fetch u.building b join fetch b.residence join fetch r.resident left join fetch r.assignee order by r.updatedAt desc")
    List<Report> findAllForAgency();

    boolean existsByUnitId(UUID unitId);

    @Query("select count(r) > 0 from Report r where r.unit.building.residence.id = :residenceId")
    boolean existsForResidence(@Param("residenceId") UUID residenceId);

    @Query("select r.status, count(r) from Report r group by r.status")
    List<Object[]> countPerStatus();

    @Query("select r.resident.id, count(r) from Report r group by r.resident.id")
    List<Object[]> countPerResident();

    @Modifying
    @Query("delete from Report r where r.resident.id = :residentId")
    int deleteByResident(@Param("residentId") UUID residentId);

    @Query("select r.unit.building.residence.agency.id, count(r) from Report r where r.status in :statuses group by r.unit.building.residence.agency.id")
    List<Object[]> countPerAgency(@Param("statuses") java.util.Collection<com.immoagency.entity.enums.ReportStatus> statuses);
}
