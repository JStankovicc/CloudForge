package com.raf.nwp.service;

import com.raf.nwp.dto.*;
import com.raf.nwp.model.ErrorMessage;
import com.raf.nwp.model.Machine;
import com.raf.nwp.model.MachineOperation;
import com.raf.nwp.model.MachineStatus;
import com.raf.nwp.model.Permission;
import com.raf.nwp.repository.ErrorMessageRepository;
import com.raf.nwp.repository.MachineRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import org.springframework.scheduling.support.CronTrigger;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class MachineService {

    @Autowired
    private MachineRepository machineRepository;

    @Autowired
    private ErrorMessageRepository errorMessageRepository;

    @Autowired
    private TaskScheduler taskScheduler;

    @Autowired
    private WebSocketService webSocketService;

    private final Set<Long> machinesInProgress = ConcurrentHashMap.newKeySet();

    public PageResponse<MachineResponse> getAllMachines(Integer page, Integer size) {
        if (page == null || page < 0) {
            page = 0;
        }
        if (size == null || size < 1) {
            size = 10;
        }
        if (size > 15) {
            size = 15;
        }

        Pageable pageable = PageRequest.of(page, size);
        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        
        Page<Machine> machinePage;
        if (isAdmin) {
            machinePage = machineRepository.findByActiveTrue(pageable);
        } else {
            machinePage = machineRepository.findByActiveTrueAndCreatedBy(userId, pageable);
        }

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
        Integer page = request.getPage() != null ? request.getPage() : 0;
        Integer size = request.getSize() != null ? request.getSize() : 10;

        if (page < 0) {
            page = 0;
        }
        if (size < 1) {
            size = 10;
        }
        if (size > 15) {
            size = 15;
        }

        Pageable pageable = PageRequest.of(page, size);
        
        String name = (request.getName() != null && !request.getName().trim().isEmpty()) 
                ? request.getName() : null;
        MachineStatus status = request.getStatus();
        Long createdBy = request.getCreatedBy();
        
        LocalDateTime dateFrom = request.getDateFrom() != null
                ? request.getDateFrom().atStartOfDay() : null;
        LocalDateTime dateTo = request.getDateTo() != null 
                ? request.getDateTo().plusDays(1).atStartOfDay() : null;
        
        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        
        Page<Machine> machinePage;
        if (isAdmin) {
            machinePage = machineRepository.searchMachines(name, status, createdBy, dateFrom, dateTo, pageable);
        } else {
            machinePage = machineRepository.searchMachinesByUser(userId, name, status, dateFrom, dateTo, pageable);
        }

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
        HttpServletRequest httpRequest = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                .getRequest();
        Long userId = (Long) httpRequest.getAttribute("userId");

        Machine machine = new Machine();
        machine.setName(request.getName());
        machine.setStatus(MachineStatus.STOPPED);
        machine.setCreatedBy(userId);
        machine.setActive(true);
        machine.setCreatedAt(LocalDateTime.now());

        machine = machineRepository.save(machine);
        return mapToMachineResponse(machine);
    }

    @Transactional
    public MachineResponse executeOperation(Long machineId, MachineOperationRequest request) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mašina sa ID " + machineId + " nije pronađena"));

        if (!machine.getActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina je obrisana");
        }

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nemate dozvolu za upravljanje ovom mašinom");
        }

        MachineOperation operation = request.getOperation();
        
        if (operation == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Operacija je obavezna");
        }
        
        if (machinesInProgress.contains(machineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Operacija na mašini je već u toku");
        }

        LocalDateTime scheduledDate = request.getScheduledDate();

        if (scheduledDate != null && scheduledDate.isAfter(LocalDateTime.now())) {
            String cronExpression = String.format("0 %d %d %d %d *",
                    scheduledDate.getMinute(),
                    scheduledDate.getHour(),
                    scheduledDate.getDayOfMonth(),
                    scheduledDate.getMonthValue());

            CronTrigger cronTrigger = new CronTrigger(cronExpression, java.time.ZoneId.of("Europe/Belgrade"));
            
            taskScheduler.schedule(() -> {
                try {
                    executeOperationDirectly(machineId, operation);
                } catch (Exception e) {
                }
            }, cronTrigger);
            
            return mapToMachineResponse(machine);
        }

        return executeOperationDirectly(machineId, operation);
    }

    @Transactional
    public void destroyMachine(Long machineId) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mašina sa ID " + machineId + " nije pronađena"));

        if (!machine.getActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina je već obrisana");
        }

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nemate dozvolu za brisanje ove mašine");
        }

        machine.setActive(false);
        machineRepository.save(machine);
    }

    public List<ErrorMessageResponse> getErrorMessages(Long machineId) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mašina sa ID " + machineId + " nije pronađena"));

        Long userId = getCurrentUserId();
        boolean isAdmin = hasAdminPermission();
        if (!isAdmin && !machine.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nemate dozvolu za pregled grešaka ove mašine");
        }

        List<ErrorMessage> errors = errorMessageRepository.findByMachineIdOrderByDateDesc(machineId);
        return errors.stream()
                .map(this::mapToErrorMessageResponse)
                .collect(Collectors.toList());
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

    private void createErrorMessage(Long machineId, MachineOperation operation, String message) {
        ErrorMessage errorMessage = new ErrorMessage();
        errorMessage.setDate(LocalDateTime.now());
        errorMessage.setMachineId(machineId);
        errorMessage.setOperation(operation);
        errorMessage.setMessage(message);
        errorMessageRepository.save(errorMessage);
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

    private ErrorMessageResponse mapToErrorMessageResponse(ErrorMessage errorMessage) {
        ErrorMessageResponse response = new ErrorMessageResponse();
        response.setId(errorMessage.getId());
        response.setDate(errorMessage.getDate());
        response.setMachineId(errorMessage.getMachineId());
        response.setOperation(errorMessage.getOperation());
        response.setMessage(errorMessage.getMessage());
        return response;
    }

    @Async
    @Transactional
    protected MachineResponse executeOperationDirectly(Long machineId, MachineOperation operation) {
        if (!machinesInProgress.add(machineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Operacija na mašini je već u toku");
        }

        MachineStatus intermediateStatus;
        MachineStatus finalStatus;

        switch (operation) {
            case START:
                intermediateStatus = MachineStatus.STARTING;
                finalStatus = MachineStatus.RUNNING;
                break;
            case STOP:
                intermediateStatus = MachineStatus.STOPPING;
                finalStatus = MachineStatus.STOPPED;
                break;
            case RESTART:
                intermediateStatus = MachineStatus.RESTARTING;
                finalStatus = MachineStatus.RUNNING;
                break;
            default:
                machinesInProgress.remove(machineId);
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nepoznata operacija");
        }

        try {
            Machine machine = machineRepository.findById(machineId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mašina sa ID " + machineId + " nije pronađena"));

            if (!machine.getActive()) {
                machinesInProgress.remove(machineId);
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina je obrisana");
            }

            if (operation == MachineOperation.START && machine.getStatus() == MachineStatus.RUNNING) {
                machinesInProgress.remove(machineId);
                createErrorMessage(machineId, operation, "Mašina je već upaljena");
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina je već upaljena");
            }

            if (operation == MachineOperation.STOP && machine.getStatus() == MachineStatus.STOPPED) {
                machinesInProgress.remove(machineId);
                createErrorMessage(machineId, operation, "Mašina je već ugašena");
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina je već ugašena");
            }

            if (operation == MachineOperation.RESTART && machine.getStatus() == MachineStatus.STOPPED) {
                machinesInProgress.remove(machineId);
                createErrorMessage(machineId, operation, "Mašina mora biti upaljena da bi bila restartovana");
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mašina mora biti upaljena da bi bila restartovana");
            }

            machine.setStatus(intermediateStatus);
            machine = machineRepository.save(machine);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, intermediateStatus));

            Random random = new Random();
            int randomDelay = random.nextInt(6);
            int totalDelay = 10 + randomDelay;
            Thread.sleep(totalDelay * 1000L);

            machine = machineRepository.findById(machineId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mašina sa ID " + machineId + " nije pronađena"));

            machine.setStatus(finalStatus);
            machine = machineRepository.save(machine);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, finalStatus));

            return mapToMachineResponse(machine);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            machinesInProgress.remove(machineId);
            Machine machine = machineRepository.findById(machineId).orElse(null);
            if (machine != null) {
                MachineStatus previousStatus = (operation == MachineOperation.START) ? MachineStatus.STOPPED :
                        (operation == MachineOperation.STOP) ? MachineStatus.RUNNING : MachineStatus.RUNNING;
                machine.setStatus(previousStatus);
                machineRepository.save(machine);
                webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, previousStatus));
            }
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Operacija je prekinuta");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            machinesInProgress.remove(machineId);
            createErrorMessage(machineId, operation, "Greška pri izvršavanju operacije: " + e.getMessage());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Greška pri izvršavanju operacije");
        } finally {
            machinesInProgress.remove(machineId);
        }
    }
}

