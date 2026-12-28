package com.raf.nwp.controller;

import com.raf.nwp.annotation.RequiresPermission;
import com.raf.nwp.dto.*;
import com.raf.nwp.model.Permission;
import com.raf.nwp.service.MachineService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/machines")
public class MachineController {

    @Autowired
    private MachineService machineService;

    @GetMapping
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<PageResponse<MachineResponse>> getAllMachines(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        PageResponse<MachineResponse> machines = machineService.getAllMachines(page, size);
        return ResponseEntity.ok(machines);
    }

    @PostMapping("/search")
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<PageResponse<MachineResponse>> searchMachines(
            @RequestBody MachineSearchRequest request) {
        PageResponse<MachineResponse> machines = machineService.searchMachines(request);
        return ResponseEntity.ok(machines);
    }

    @PostMapping
    @RequiresPermission(Permission.CREATE_MACHINE)
    public ResponseEntity<MachineResponse> createMachine(
            @Valid @RequestBody CreateMachineRequest request) {
        MachineResponse machine = machineService.createMachine(request);
        return ResponseEntity.ok(machine);
    }

    @PostMapping("/{id}/start")
    @RequiresPermission(Permission.START_MACHINE)
    public ResponseEntity<MachineResponse> startMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        if (request == null) {
            request = new MachineOperationRequest();
            request.setOperation(com.raf.nwp.model.MachineOperation.START);
        } else {
            request.setOperation(com.raf.nwp.model.MachineOperation.START);
        }
        MachineResponse machine = machineService.executeOperation(id, request);
        return ResponseEntity.ok(machine);
    }

    @PostMapping("/{id}/stop")
    @RequiresPermission(Permission.STOP_MACHINE)
    public ResponseEntity<MachineResponse> stopMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        if (request == null) {
            request = new MachineOperationRequest();
            request.setOperation(com.raf.nwp.model.MachineOperation.STOP);
        } else {
            request.setOperation(com.raf.nwp.model.MachineOperation.STOP);
        }

        MachineResponse machine = machineService.executeOperation(id, request);
        return ResponseEntity.ok(machine);
    }

    @PostMapping("/{id}/restart")
    @RequiresPermission(Permission.RESTART_MACHINE)
    public ResponseEntity<MachineResponse> restartMachine(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid MachineOperationRequest request) {
        if (request == null) {
            request = new MachineOperationRequest();
            request.setOperation(com.raf.nwp.model.MachineOperation.RESTART);
        } else {
            request.setOperation(com.raf.nwp.model.MachineOperation.RESTART);
        }
        MachineResponse machine = machineService.executeOperation(id, request);
        return ResponseEntity.ok(machine);
    }

    @DeleteMapping("/{id}")
    @RequiresPermission(Permission.DESTROY_MACHINE)
    public ResponseEntity<Void> destroyMachine(@PathVariable Long id) {
        machineService.destroyMachine(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/errors")
    @RequiresPermission(Permission.SEARCH_MACHINES)
    public ResponseEntity<List<ErrorMessageResponse>> getErrorMessages(@PathVariable Long id) {
        List<ErrorMessageResponse> errors = machineService.getErrorMessages(id);
        return ResponseEntity.ok(errors);
    }
}

