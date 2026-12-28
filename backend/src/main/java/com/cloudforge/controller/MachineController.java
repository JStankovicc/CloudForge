package com.cloudforge.controller;

import com.cloudforge.annotation.RequiresPermission;
import com.cloudforge.dto.*;
import com.cloudforge.model.MachineOperation;
import com.cloudforge.model.Permission;
import com.cloudforge.service.MachineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/machines")
@RequiredArgsConstructor
public class MachineController {

    private final MachineService machineService;

    @GetMapping
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<PageResponse<MachineResponse>> getAllMachines(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(machineService.getAllMachines(page, size));
    }

    @PostMapping("/search")
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<PageResponse<MachineResponse>> searchMachines(
            @RequestBody MachineSearchRequest request) {
        return ResponseEntity.ok(machineService.searchMachines(request));
    }

    @PostMapping
    @RequiresPermission(Permission.CREATE_MACHINE)
    public ResponseEntity<MachineResponse> createMachine(
            @Valid @RequestBody CreateMachineRequest request) {
        return ResponseEntity.ok(machineService.createMachine(request));
    }

    @PostMapping("/{id}/start")
    @RequiresPermission(Permission.START_MACHINE)
    public ResponseEntity<MachineResponse> startMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        MachineOperationRequest opRequest = request != null ? request : new MachineOperationRequest();
        opRequest.setOperation(MachineOperation.START);
        return ResponseEntity.ok(machineService.executeOperation(id, opRequest));
    }

    @PostMapping("/{id}/stop")
    @RequiresPermission(Permission.STOP_MACHINE)
    public ResponseEntity<MachineResponse> stopMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        MachineOperationRequest opRequest = request != null ? request : new MachineOperationRequest();
        opRequest.setOperation(MachineOperation.STOP);
        return ResponseEntity.ok(machineService.executeOperation(id, opRequest));
    }

    @PostMapping("/{id}/restart")
    @RequiresPermission(Permission.RESTART_MACHINE)
    public ResponseEntity<MachineResponse> restartMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        MachineOperationRequest opRequest = request != null ? request : new MachineOperationRequest();
        opRequest.setOperation(MachineOperation.RESTART);
        return ResponseEntity.ok(machineService.executeOperation(id, opRequest));
    }

    @DeleteMapping("/{id}")
    @RequiresPermission(Permission.DESTROY_MACHINE)
    public ResponseEntity<Void> destroyMachine(@PathVariable Long id) {
        machineService.destroyMachine(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/errors")
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<List<ErrorMessageResponse>> getAllErrorMessages() {
        return ResponseEntity.ok(machineService.getAllErrorMessages());
    }

    @GetMapping("/{id}/errors")
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<List<ErrorMessageResponse>> getErrorMessages(@PathVariable Long id) {
        return ResponseEntity.ok(machineService.getErrorMessages(id));
    }
}
