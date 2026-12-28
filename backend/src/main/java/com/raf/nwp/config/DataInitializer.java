package com.raf.nwp.config;

import com.raf.nwp.model.ErrorMessage;
import com.raf.nwp.model.Machine;
import com.raf.nwp.model.MachineOperation;
import com.raf.nwp.model.MachineStatus;
import com.raf.nwp.model.Permission;
import com.raf.nwp.model.User;
import com.raf.nwp.repository.ErrorMessageRepository;
import com.raf.nwp.repository.MachineRepository;
import com.raf.nwp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MachineRepository machineRepository;

    @Autowired
    private ErrorMessageRepository errorMessageRepository;

    @Override
    public void run(String... args) throws Exception {
        if (!userRepository.existsByEmail("jovan@raf.rs")) {
            User jovan = new User();
            jovan.setFirstName("Jovan");
            jovan.setLastName("Stanković");
            jovan.setEmail("jovan@raf.rs");
            jovan.setPassword("123");
            Set<Permission> jovanPermissions = new HashSet<>();
            jovanPermissions.add(Permission.READ_USERS);
            jovanPermissions.add(Permission.CREATE_USERS);
            jovanPermissions.add(Permission.UPDATE_USERS);
            jovanPermissions.add(Permission.DELETE_USERS);
            jovanPermissions.add(Permission.SEARCH_MACHINES);
            jovanPermissions.add(Permission.START_MACHINE);
            jovanPermissions.add(Permission.STOP_MACHINE);
            jovanPermissions.add(Permission.RESTART_MACHINE);
            jovanPermissions.add(Permission.CREATE_MACHINE);
            jovanPermissions.add(Permission.DESTROY_MACHINE);
            jovanPermissions.add(Permission.ADMIN_ALL_MACHINES);
            jovan.setPermissions(jovanPermissions);
            userRepository.save(jovan);
        }

        if (!userRepository.existsByEmail("petar@raf.rs")) {
            User petar = new User();
            petar.setFirstName("Petar");
            petar.setLastName("Petrović");
            petar.setEmail("petar@raf.rs");
            petar.setPassword("123");
            Set<Permission> petarPermissions = new HashSet<>();
            petarPermissions.add(Permission.SEARCH_MACHINES);
            petarPermissions.add(Permission.START_MACHINE);
            petarPermissions.add(Permission.STOP_MACHINE);
            petarPermissions.add(Permission.RESTART_MACHINE);
            petarPermissions.add(Permission.CREATE_MACHINE);
            petarPermissions.add(Permission.DESTROY_MACHINE);
            petar.setPermissions(petarPermissions);
            userRepository.save(petar);
        }

        if (!userRepository.existsByEmail("marko@raf.rs")) {
            User marko = new User();
            marko.setFirstName("Marko");
            marko.setLastName("Marković");
            marko.setEmail("marko@raf.rs");
            marko.setPassword("123");
            marko.setPermissions(new HashSet<>());
            userRepository.save(marko);
        }

        if (machineRepository.count() == 0) {
            User jovan = userRepository.findByEmail("jovan@raf.rs").orElse(null);
            User petar = userRepository.findByEmail("petar@raf.rs").orElse(null);

            Long jovanId = jovan != null ? jovan.getId() : 1L;
            Long petarId = petar != null ? petar.getId() : 2L;

            Machine machine1 = createMachine("Mašina 01", MachineStatus.RUNNING, jovanId, LocalDate.of(2023, 7, 15));
            Machine machine2 = createMachine("Mašina 02", MachineStatus.RUNNING, jovanId, LocalDate.of(2023, 11, 22));
            Machine machine3 = createMachine("Mašina 03", MachineStatus.STOPPED, jovanId, LocalDate.of(2024, 3, 8));
            Machine machine4 = createMachine("Mašina 04", MachineStatus.STOPPED, petarId, LocalDate.of(2024, 6, 30));
            Machine machine5 = createMachine("Mašina 05", MachineStatus.RUNNING, petarId, LocalDate.of(2024, 9, 14));
            Machine machine6 = createMachine("Mašina 06", MachineStatus.STOPPED, petarId, LocalDate.of(2025, 11, 11));
            Machine machine7 = createMachine("Mašina 07", MachineStatus.RUNNING, jovanId, LocalDate.of(2023, 5, 10));
            Machine machine8 = createMachine("Mašina 08", MachineStatus.STOPPED, jovanId, LocalDate.of(2024, 1, 15));
            Machine machine9 = createMachine("Mašina 09", MachineStatus.RUNNING, petarId, LocalDate.of(2024, 4, 20));
            Machine machine10 = createMachine("Mašina 10", MachineStatus.STOPPED, jovanId, LocalDate.of(2024, 8, 5));
            Machine machine11 = createMachine("Mašina 11", MachineStatus.RUNNING, petarId, LocalDate.of(2024, 10, 12));
            Machine machine12 = createMachine("Mašina 12", MachineStatus.STOPPED, jovanId, LocalDate.of(2025, 1, 8));
            Machine machine13 = createMachine("Mašina 13", MachineStatus.RUNNING, petarId, LocalDate.of(2025, 3, 25));
            Machine machine14 = createMachine("Mašina 14", MachineStatus.STOPPED, jovanId, LocalDate.of(2025, 6, 18));
            Machine machine15 = createMachine("Mašina 15", MachineStatus.RUNNING, petarId, LocalDate.of(2025, 9, 30));

            machineRepository.save(machine1);
            machineRepository.save(machine2);
            machineRepository.save(machine3);
            machineRepository.save(machine4);
            machineRepository.save(machine5);
            machineRepository.save(machine6);
            machineRepository.save(machine7);
            machineRepository.save(machine8);
            machineRepository.save(machine9);
            machineRepository.save(machine10);
            machineRepository.save(machine11);
            machineRepository.save(machine12);
            machineRepository.save(machine13);
            machineRepository.save(machine14);
            machineRepository.save(machine15);

            createErrorMessage(machine1.getId(), MachineOperation.START, "Mašina je već upaljena", LocalDateTime.of(2025, 11, 10, 14, 30));
            createErrorMessage(machine2.getId(), MachineOperation.STOP, "Mašina je već ugašena", LocalDateTime.of(2025, 11, 10, 15, 45));
            createErrorMessage(machine4.getId(), MachineOperation.RESTART, "Mašina mora biti upaljena da bi bila restartovana", LocalDateTime.of(2025, 11, 11, 9, 15));
            createErrorMessage(machine5.getId(), MachineOperation.STOP, "Mašina je već ugašena", LocalDateTime.of(2025, 11, 11, 11, 20));
        }
    }

    private Machine createMachine(String name, MachineStatus status, Long createdBy, LocalDate date) {
        Machine machine = new Machine();
        machine.setName(name);
        machine.setStatus(status);
        machine.setCreatedBy(createdBy);
        machine.setActive(true);
        machine.setCreatedAt(date.atStartOfDay());
        return machine;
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
