package com.cloudforge.service;

import com.cloudforge.dto.MachineStatusUpdate;
import com.cloudforge.model.ErrorMessage;
import com.cloudforge.model.Machine;
import com.cloudforge.model.MachineOperation;
import com.cloudforge.model.MachineStatus;
import com.cloudforge.repository.ErrorMessageRepository;
import com.cloudforge.repository.MachineRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
@Slf4j
public class MachineOperationExecutor {

    private final MachineRepository machineRepository;
    private final ErrorMessageRepository errorMessageRepository;
    private final WebSocketService webSocketService;

    @Value("${cloudforge.simulation.min-delay-seconds:10}")
    private int minDelaySeconds;

    @Value("${cloudforge.simulation.max-extra-delay-seconds:5}")
    private int maxExtraDelaySeconds;

    private final Set<Long> machinesInProgress = ConcurrentHashMap.newKeySet();

    public boolean tryAcquire(Long machineId) {
        return machinesInProgress.add(machineId);
    }

    public void release(Long machineId) {
        machinesInProgress.remove(machineId);
    }

    public boolean isInProgress(Long machineId) {
        return machinesInProgress.contains(machineId);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveErrorMessage(Long machineId, MachineOperation operation, String message) {
        ErrorMessage errorMessage = new ErrorMessage();
        errorMessage.setDate(LocalDateTime.now());
        errorMessage.setMachineId(machineId);
        errorMessage.setOperation(operation);
        errorMessage.setMessage(message);
        errorMessageRepository.save(errorMessage);
    }

    @Transactional
    public Machine setIntermediateStatus(Long machineId, MachineStatus intermediateStatus) {
        Machine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine with ID " + machineId + " not found"));
        machine.setStatus(intermediateStatus);
        return machineRepository.saveAndFlush(machine);
    }

    @Transactional
    public void updateStatus(Long machineId, MachineStatus status) {
        machineRepository.findById(machineId).ifPresent(machine -> {
            machine.setStatus(status);
            machineRepository.saveAndFlush(machine);
        });
    }

    @Async
    public void completeOperationAsync(Long machineId, MachineOperation operation,
                                       MachineStatus finalStatus, MachineStatus rollbackStatus) {
        try {
            sleepSimulatedDelay();
            updateStatus(machineId, finalStatus);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, finalStatus));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Async operation {} interrupted for machine {}", operation, machineId);
            updateStatus(machineId, rollbackStatus);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, rollbackStatus));
        } catch (Exception e) {
            log.error("Async operation {} failed for machine {}", operation, machineId, e);
            saveErrorMessage(machineId, operation, "Operation failed: " + e.getMessage());
            updateStatus(machineId, rollbackStatus);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, rollbackStatus));
        } finally {
            release(machineId);
        }
    }

    public void executeScheduledOperation(Long machineId, MachineOperation operation) {
        if (!tryAcquire(machineId)) {
            saveErrorMessage(machineId, operation, "Scheduled operation failed: another operation is already in progress");
            return;
        }

        MachineStatus rollbackStatus = null;
        boolean transitioned = false;

        try {
            Machine machine = machineRepository.findById(machineId).orElse(null);
            if (machine == null || !Boolean.TRUE.equals(machine.getActive())) {
                saveErrorMessage(machineId, operation, "Scheduled operation failed: machine not found or has been destroyed");
                return;
            }

            String validationError = validateStateTransition(machine.getStatus(), operation);
            if (validationError != null) {
                saveErrorMessage(machineId, operation, "Scheduled operation failed: " + validationError);
                return;
            }

            MachineStatus intermediateStatus = getIntermediateStatus(operation);
            MachineStatus finalStatus = getFinalStatus(operation);
            rollbackStatus = machine.getStatus();

            setIntermediateStatus(machineId, intermediateStatus);
            transitioned = true;
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, intermediateStatus));

            sleepSimulatedDelay();

            updateStatus(machineId, finalStatus);
            webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, finalStatus));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Scheduled operation {} interrupted for machine {}", operation, machineId);
            if (transitioned && rollbackStatus != null) {
                updateStatus(machineId, rollbackStatus);
                webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, rollbackStatus));
            }
        } catch (Exception e) {
            log.error("Scheduled operation {} failed for machine {}", operation, machineId, e);
            saveErrorMessage(machineId, operation, "Scheduled operation failed: " + e.getMessage());
            if (transitioned && rollbackStatus != null) {
                updateStatus(machineId, rollbackStatus);
                webSocketService.sendStatusUpdate(new MachineStatusUpdate(machineId, rollbackStatus));
            }
        } finally {
            release(machineId);
        }
    }

    public String validateStateTransition(MachineStatus currentStatus, MachineOperation operation) {
        return switch (operation) {
            case START -> currentStatus != MachineStatus.STOPPED
                    ? (currentStatus == MachineStatus.RUNNING
                        ? "Machine is already running"
                        : "Machine must be stopped to be started")
                    : null;
            case STOP -> currentStatus != MachineStatus.RUNNING
                    ? (currentStatus == MachineStatus.STOPPED
                        ? "Machine is already stopped"
                        : "Machine must be running to be stopped")
                    : null;
            case RESTART -> currentStatus != MachineStatus.RUNNING
                    ? "Machine must be running to be restarted"
                    : null;
        };
    }

    public MachineStatus getIntermediateStatus(MachineOperation operation) {
        return switch (operation) {
            case START -> MachineStatus.STARTING;
            case STOP -> MachineStatus.STOPPING;
            case RESTART -> MachineStatus.RESTARTING;
        };
    }

    public MachineStatus getFinalStatus(MachineOperation operation) {
        return switch (operation) {
            case START, RESTART -> MachineStatus.RUNNING;
            case STOP -> MachineStatus.STOPPED;
        };
    }

    private void sleepSimulatedDelay() throws InterruptedException {
        int extra = maxExtraDelaySeconds > 0 ? ThreadLocalRandom.current().nextInt(maxExtraDelaySeconds + 1) : 0;
        long totalSeconds = Math.max(0, minDelaySeconds + extra);
        if (totalSeconds > 0) {
            Thread.sleep(totalSeconds * 1000L);
        }
    }
}
