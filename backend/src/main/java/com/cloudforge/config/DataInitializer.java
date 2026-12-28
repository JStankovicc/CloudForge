package com.cloudforge.config;

import com.cloudforge.model.ErrorMessage;
import com.cloudforge.model.Machine;
import com.cloudforge.model.MachineOperation;
import com.cloudforge.model.MachineStatus;
import com.cloudforge.model.Permission;
import com.cloudforge.model.User;
import com.cloudforge.repository.ErrorMessageRepository;
import com.cloudforge.repository.MachineRepository;
import com.cloudforge.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MachineRepository machineRepository;
    private final ErrorMessageRepository errorMessageRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@cloudforge.dev")) {
            User admin = new User();
            admin.setFirstName("Alex");
            admin.setLastName("Mercer");
            admin.setEmail("admin@cloudforge.dev");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setPermissions(EnumSet.allOf(Permission.class));
            userRepository.save(admin);
        }

        if (!userRepository.existsByEmail("operator@cloudforge.dev")) {
            User operator = new User();
            operator.setFirstName("Elena");
            operator.setLastName("Vance");
            operator.setEmail("operator@cloudforge.dev");
            operator.setPassword(passwordEncoder.encode("operator123"));
            Set<Permission> operatorPermissions = EnumSet.of(
                    Permission.SEARCH_MACHINES,
                    Permission.START_MACHINE,
                    Permission.STOP_MACHINE,
                    Permission.RESTART_MACHINE,
                    Permission.CREATE_MACHINE,
                    Permission.DESTROY_MACHINE
            );
            operator.setPermissions(new HashSet<>(operatorPermissions));
            userRepository.save(operator);
        }

        if (!userRepository.existsByEmail("viewer@cloudforge.dev")) {
            User viewer = new User();
            viewer.setFirstName("Marcus");
            viewer.setLastName("Reed");
            viewer.setEmail("viewer@cloudforge.dev");
            viewer.setPassword(passwordEncoder.encode("viewer123"));
            viewer.setPermissions(new HashSet<>());
            userRepository.save(viewer);
        }

        if (machineRepository.count() == 0) {
            User admin = userRepository.findByEmail("admin@cloudforge.dev").orElse(null);
            User operator = userRepository.findByEmail("operator@cloudforge.dev").orElse(null);

            Long adminId = admin != null ? admin.getId() : 1L;
            Long operatorId = operator != null ? operator.getId() : 2L;

            Machine prodApi01 = saveMachine("prod-api-01", MachineStatus.RUNNING, adminId, LocalDate.of(2025, 1, 12));
            Machine prodApi02 = saveMachine("prod-api-02", MachineStatus.RUNNING, adminId, LocalDate.of(2025, 1, 15));
            saveMachine("prod-db-replica", MachineStatus.STOPPED, adminId, LocalDate.of(2025, 2, 3));
            Machine stagingWeb01 = saveMachine("staging-web-01", MachineStatus.STOPPED, operatorId, LocalDate.of(2025, 3, 18));
            Machine stagingWorker01 = saveMachine("staging-worker-01", MachineStatus.RUNNING, operatorId, LocalDate.of(2025, 4, 5));
            saveMachine("analytics-spark-01", MachineStatus.STOPPED, adminId, LocalDate.of(2025, 5, 20));
            saveMachine("ci-runner-eu-01", MachineStatus.RUNNING, operatorId, LocalDate.of(2025, 6, 8));
            saveMachine("cache-redis-01", MachineStatus.RUNNING, adminId, LocalDate.of(2025, 7, 14));
            saveMachine("ml-inference-gpu-01", MachineStatus.STOPPED, operatorId, LocalDate.of(2025, 8, 22));
            saveMachine("dev-sandbox-01", MachineStatus.STOPPED, operatorId, LocalDate.of(2025, 9, 10));
            saveMachine("edge-proxy-01", MachineStatus.RUNNING, adminId, LocalDate.of(2025, 10, 1));
            saveMachine("backup-vault-01", MachineStatus.STOPPED, adminId, LocalDate.of(2025, 11, 5));

            createErrorMessage(prodApi01.getId(), MachineOperation.START, "Machine is already running", LocalDateTime.of(2025, 11, 10, 14, 30));
            createErrorMessage(prodApi02.getId(), MachineOperation.STOP, "Scheduled stop skipped: machine was already stopped", LocalDateTime.of(2025, 11, 11, 15, 45));
            createErrorMessage(stagingWeb01.getId(), MachineOperation.RESTART, "Machine must be running to be restarted", LocalDateTime.of(2025, 11, 12, 9, 15));
            createErrorMessage(stagingWorker01.getId(), MachineOperation.START, "Machine is already running", LocalDateTime.of(2025, 11, 13, 11, 20));
        }
    }

    private Machine saveMachine(String name, MachineStatus status, Long createdBy, LocalDate date) {
        Machine machine = new Machine();
        machine.setName(name);
        machine.setStatus(status);
        machine.setCreatedBy(createdBy);
        machine.setActive(true);
        machine.setCreatedAt(date.atStartOfDay());
        return machineRepository.save(machine);
    }

    private void createErrorMessage(Long machineId, MachineOperation operation, String message, LocalDateTime date) {
        ErrorMessage errorMessage = new ErrorMessage();
        errorMessage.setDate(date);
        errorMessage.setMachineId(machineId);
        errorMessage.setOperation(operation);
        errorMessage.setMessage(message);
        errorMessageRepository.save(errorMessage);
    }
}
