package com.cloudforge.repository;

import com.cloudforge.model.ErrorMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ErrorMessageRepository extends JpaRepository<ErrorMessage, Long> {
    List<ErrorMessage> findByMachineIdOrderByDateDesc(Long machineId);

    List<ErrorMessage> findAllByOrderByDateDesc();

    List<ErrorMessage> findByMachineIdInOrderByDateDesc(Collection<Long> machineIds);
}
