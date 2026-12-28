package com.cloudforge.repository;

import com.cloudforge.model.Machine;
import com.cloudforge.model.MachineStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface MachineRepository extends JpaRepository<Machine, Long> {
    Page<Machine> findByActiveTrue(Pageable pageable);

    Page<Machine> findByActiveTrueAndCreatedBy(Long createdBy, Pageable pageable);

    List<Machine> findByCreatedBy(Long createdBy);

    @Query("SELECT m FROM Machine m WHERE m.active = true AND " +
           "(:name IS NULL OR LOWER(m.name) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
           "(:status IS NULL OR m.status = :status) AND " +
           "(:createdBy IS NULL OR m.createdBy = :createdBy) AND " +
           "(:dateFrom IS NULL OR m.createdAt >= :dateFrom) AND " +
           "(:dateTo IS NULL OR m.createdAt < :dateTo)")
    Page<Machine> searchMachines(
            @Param("name") String name,
            @Param("status") MachineStatus status,
            @Param("createdBy") Long createdBy,
            @Param("dateFrom") LocalDateTime dateFrom,
            @Param("dateTo") LocalDateTime dateTo,
            Pageable pageable
    );

    @Query("SELECT m FROM Machine m WHERE m.active = true AND m.createdBy = :userId AND " +
           "(:name IS NULL OR LOWER(m.name) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
           "(:status IS NULL OR m.status = :status) AND " +
           "(:dateFrom IS NULL OR m.createdAt >= :dateFrom) AND " +
           "(:dateTo IS NULL OR m.createdAt < :dateTo)")
    Page<Machine> searchMachinesByUser(
            @Param("userId") Long userId,
            @Param("name") String name,
            @Param("status") MachineStatus status,
            @Param("dateFrom") LocalDateTime dateFrom,
            @Param("dateTo") LocalDateTime dateTo,
            Pageable pageable
    );
}
