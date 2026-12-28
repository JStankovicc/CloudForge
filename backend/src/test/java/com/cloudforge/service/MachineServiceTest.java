package com.cloudforge.service;

import com.cloudforge.dto.CreateMachineRequest;
import com.cloudforge.dto.ErrorMessageResponse;
import com.cloudforge.dto.MachineOperationRequest;
import com.cloudforge.dto.MachineResponse;
import com.cloudforge.dto.PageResponse;
import com.cloudforge.model.Machine;
import com.cloudforge.model.MachineOperation;
import com.cloudforge.model.MachineStatus;
import com.cloudforge.model.Permission;
import com.cloudforge.repository.ErrorMessageRepository;
import com.cloudforge.repository.MachineRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class MachineServiceTest {

    @Autowired
    private MachineService machineService;

    @Autowired
    private MachineRepository machineRepository;

    @Autowired
    private ErrorMessageRepository errorMessageRepository;

    @BeforeEach
    void setUp() {
        errorMessageRepository.deleteAll();
        machineRepository.deleteAll();
    }

    @AfterEach
    void tearDown() {
        RequestContextHolder.resetRequestAttributes();
    }

    private void mockUserContext(Long userId, List<String> permissions) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setAttribute("userId", userId);
        request.setAttribute("permissions", permissions);
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
    }

    @Test
    void nonAdminOnlySeesOwnMachinesWhileAdminSeesAll() {
        mockUserContext(10L, List.of(Permission.CREATE_MACHINE.name(), Permission.SEARCH_MACHINES.name()));
        machineService.createMachine(new CreateMachineRequest("user10-vm"));

        mockUserContext(20L, List.of(Permission.CREATE_MACHINE.name(), Permission.SEARCH_MACHINES.name()));
        machineService.createMachine(new CreateMachineRequest("user20-vm"));

        PageResponse<MachineResponse> user20Page = machineService.getAllMachines(0, 10);
        assertEquals(1, user20Page.getTotalElements());
        assertEquals("user20-vm", user20Page.getContent().get(0).getName());

        mockUserContext(1L, List.of(Permission.SEARCH_MACHINES.name(), Permission.ADMIN_ALL_MACHINES.name()));
        PageResponse<MachineResponse> adminPage = machineService.getAllMachines(0, 10);
        assertEquals(2, adminPage.getTotalElements());
    }

    @Test
    void destroyRequiresStoppedStatus() {
        Machine running = new Machine();
        running.setName("active-vm");
        running.setStatus(MachineStatus.RUNNING);
        running.setCreatedBy(10L);
        running.setActive(true);
        running.setCreatedAt(LocalDateTime.now());
        running = machineRepository.save(running);

        mockUserContext(10L, List.of(Permission.DESTROY_MACHINE.name()));
        Long machineId = running.getId();

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> machineService.destroyMachine(machineId));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());

        running.setStatus(MachineStatus.STOPPED);
        machineRepository.save(running);

        machineService.destroyMachine(machineId);
        assertFalse(machineRepository.findById(machineId).orElseThrow().getActive());
    }

    @Test
    void invalidStateTransitionPersistsErrorMessage() {
        mockUserContext(10L, List.of(Permission.CREATE_MACHINE.name(), Permission.RESTART_MACHINE.name(), Permission.SEARCH_MACHINES.name()));
        MachineResponse created = machineService.createMachine(new CreateMachineRequest("stopped-vm"));

        MachineOperationRequest restartRequest = new MachineOperationRequest(MachineOperation.RESTART, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> machineService.executeOperation(created.getId(), restartRequest)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());

        List<ErrorMessageResponse> errors = machineService.getAllErrorMessages();
        assertEquals(1, errors.size());
        assertEquals("stopped-vm", errors.get(0).getMachineName());
        assertEquals(MachineOperation.RESTART, errors.get(0).getOperation());
        assertTrue(errors.get(0).getMessage().toLowerCase().contains("running"));
    }

    @Test
    void pastScheduledDateIsRejected() {
        mockUserContext(10L, List.of(Permission.CREATE_MACHINE.name(), Permission.START_MACHINE.name()));
        MachineResponse created = machineService.createMachine(new CreateMachineRequest("sched-vm"));

        MachineOperationRequest pastRequest = new MachineOperationRequest(
                MachineOperation.START,
                LocalDateTime.now().minusMinutes(5)
        );

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> machineService.executeOperation(created.getId(), pastRequest)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }
}
