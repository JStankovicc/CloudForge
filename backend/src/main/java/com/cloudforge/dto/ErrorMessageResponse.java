package com.cloudforge.dto;

import com.cloudforge.model.MachineOperation;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ErrorMessageResponse {
    private Long id;
    private LocalDateTime date;
    private Long machineId;
    private String machineName;
    private MachineOperation operation;
    private String message;
}
