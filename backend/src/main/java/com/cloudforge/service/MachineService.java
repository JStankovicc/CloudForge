package com.cloudforge.service;

import com.cloudforge.dto.*;
import com.cloudforge.model.ErrorMessage;
import com.cloudforge.model.Machine;
import com.cloudforge.model.MachineOperation;
import com.cloudforge.model.MachineStatus;
import com.cloudforge.model.Permission;
import com.cloudforge.repository.ErrorMessageRepository;
import com.cloudforge.repository.MachineRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MachineService {

    private final MachineRepository machineRepository;
    private final ErrorMessageRepository errorMessageRepository;
    private final TaskScheduler taskScheduler;
    private final WebSocketService webSocketService;
    private final MachineOperationExecutor operationExecutor;

    public PageResponse<MachineResponse> getAllMachines(Integer page, Integer size) {
        int safePage = (page == null || page < 0) ? 0 : page;
        int safeSize = normalizePageSize(size);

        Pageable pageable = PageRequest.of(safePage, safeSize);
        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();

        Page<Machine> machinePage = isAdmin
                ? machineRepository.findByActiveTrue(pageable)
                : machineRepository.findByActiveTrueAndCreatedBy(userId, pageable);

        List<MachineResponse> content = machinePage.getContent().stream()
                .map(this::mapToMachineResponse)
                .collect(Collectors.toList());

        return new PageResponse<>(
                content,
                machinePage.getNumber(),
                machinePage.getSize(),
                machinePage.getTotalElements(),
                machinePage.getTotalPages()
        );
    }

    public PageResponse<MachineResponse> searchMachines(MachineSearchRequest request) {
        int safePage = (request.getPage() == null || request.getPage() < 0) ? 0 : request.getPage();
        int safeSize = normalizePageSize(request.getSize());

        Pageable pageable = PageRequest.of(safePage, safeSize);

        String name = (request.getName() != null && !request.getName().trim().isEmpty())
                ? request.getName().trim() : null;
        MachineStatus status = request.getStatus();
        Long createdBy = request.getCreatedBy();

        LocalDateTime dateFrom = request.getDateFrom() != null
                ? request.getDateFrom().atStartOfDay() : null;
        LocalDateTime dateTo = request.getDateTo() != null
                ? request.getDateTo().plusDays(1).atStartOfDay() : null;

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();

        Page<Machine> machinePage = isAdmin
                ? machineRepository.searchMachines(name, status, createdBy, dateFrom, dateTo, pageable)
                : machineRepository.searchMachinesByUser(userId, name, status, dateFrom, dateTo, pageable);

        List<MachineResponse> content = machinePage.getContent().stream()
                .map(this::mapToMachineResponse)
                .collect(Collectors.toList());

        return new PageResponse<>(
                content,
                machinePage.getNumber(),
                machinePage.getSize(),
                machinePage.getTotalElements(),
                machinePage.getTotalPages()
        );
    }

    @Transactional
    public MachineResponse createMachine(CreateMachineRequest request) {
        Long userId = getCurrentUserId();

        Machine machine = new Machine();
        machine.setName(request.getName().trim());
        machine.setStatus(MachineStatus.STOPPED);
        machine.setCreatedBy(userId);
        machine.setActive(true);
        machine.setCreatedAt(LocalDateTime.now());

        machine = machineRepository.save(machine);
        return mapToMachineResponse(machine);
    }

    public MachineResponse executeOperation(Long machineId, MachineOperationRequest request) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine with ID " + machineId + " not found"));

        if (!Boolean.TRUE.equals(machine.getActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Machine has been destroyed");
        }

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to manage this machine");
        }

        MachineOperation operation = request.getOperation();
        if (operation == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Operation is required");
        }

        LocalDateTime scheduledDate = request.getScheduledDate();
        if (scheduledDate != null) {
            if (!scheduledDate.isAfter(LocalDateTime.now())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Scheduled date must be in the future");
            }

            Instant runAt = scheduledDate.atZone(ZoneId.systemDefault()).toInstant();
            taskScheduler.schedule(() -> operationExecutor.executeScheduledOperation(machineId, operation), runAt);
            return mapToMachineResponse(machine);
        }

        if (operationExecutor.isInProgress(machineId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An operation is already in progress on this machine");
        }

        String validationError = operationExecutor.validateStateTransition(machine.getStatus(), operation);
        if (validationError != null) {
            operationExecutor.saveErrorMessage(machineId, operation, validationError);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, validationError);
        }

        if (!operationExecutor.tryAcquire(machineId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An operation is already in progress on this machine");
        }

        MachineStatus intermediateStatus = operationExecutor.getIntermediateStatus(operation);
        MachineStatus finalStatus = operationExecutor.getFinalStatus(operation);
        MachineStatus rollbackStatus = machine.getStatus();

        Machine updated;
        try {
            updated = operationExecutor.setIntermediateStatus(machineId, intermediateStatus);
        } catch (RuntimeException ex) {
            operationExecutor.release(machineId);
            throw ex;
        }

        webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, intermediateStatus));
        operationExecutor.completeOperationAsync(machineId, operation, finalStatus, rollbackStatus);

        return mapToMachineResponse(updated);
    }

    @Transactional
    public void destroyMachine(Long machineId) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine with ID " + machineId + " not found"));

        if (!Boolean.TRUE.equals(machine.getActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Machine is already destroyed");
        }

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to destroy this machine");
        }

        if (operationExecutor.isInProgress(machineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot destroy a machine while an operation is in progress");
        }

        if (machine.getStatus() != MachineStatus.STOPPED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Machine must be stopped before it can be destroyed");
        }

        machine.setActive(false);
        machineRepository.save(machine);
    }

    public List<ErrorMessageResponse> getErrorMessages(Long machineId) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine with ID " + machineId + " not found"));

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to view errors for this machine");
        }

        List<ErrorMessage> errors = errorMessageRepository.findByMachineIdOrderByDateDesc(machineId);
        return errors.stream()
                .map(error -> mapToErrorMessageResponse(error, machine.getName()))
                .collect(Collectors.toList());
    }

    public List<ErrorMessageResponse> getAllErrorMessages() {
        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();

        List<Machine> accessibleMachines = isAdmin
                ? machineRepository.findAll()
                : machineRepository.findByCreatedBy(userId);

        if (accessibleMachines.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, String> machineNames = accessibleMachines.stream()
                .collect(Collectors.toMap(Machine::getId, Machine::getName, (a, b) -> a));

        List<ErrorMessage> errors = isAdmin
                ? errorMessageRepository.findAllByOrderByDateDesc()
                : errorMessageRepository.findByMachineIdInOrderByDateDesc(machineNames.keySet());

        return errors.stream()
                .map(error -> mapToErrorMessageResponse(error, machineNames.getOrDefault(error.getMachineId(), "Machine #" + error.getMachineId())))
                .collect(Collectors.toList());
    }

    private int normalizePageSize(Integer size) {
        if (size == null || size < 1) {
            return 10;
        }
        return Math.min(size, 15);
    }

    private Long getCurrentUserId() {
        HttpServletRequest httpRequest = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                .getRequest();
        return (Long) httpRequest.getAttribute("userId");
    }

    @SuppressWarnings("unchecked")
    private boolean hasAdminPermission() {
        HttpServletRequest httpRequest = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                .getRequest();
        List<String> permissions = (List<String>) httpRequest.getAttribute("permissions");
        if (permissions == null) {
            return false;
        }
        return permissions.stream()
                .anyMatch(perm -> perm.equalsIgnoreCase(Permission.ADMIN_ALL_MACHINES.name()));
    }

    private MachineResponse mapToMachineResponse(Machine machine) {
        MachineResponse response = new MachineResponse();
        response.setId(machine.getId());
        response.setName(machine.getName());
        response.setStatus(machine.getStatus());
        response.setCreatedBy(machine.getCreatedBy());
        response.setActive(machine.getActive());
        response.setCreatedAt(machine.getCreatedAt());
        return response;
    }

    private ErrorMessageResponse mapToErrorMessageResponse(ErrorMessage errorMessage, String machineName) {
        ErrorMessageResponse response = new ErrorMessageResponse();
        response.setId(errorMessage.getId());
        response.setDate(errorMessage.getDate());
        response.setMachineId(errorMessage.getMachineId());
        response.setMachineName(machineName);
        response.setOperation(errorMessage.getOperation());
        response.setMessage(errorMessage.getMessage());
        return response;
    }
}
