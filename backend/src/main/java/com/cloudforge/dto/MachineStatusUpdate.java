package com.cloudforge.dto;

import com.cloudforge.model.MachineStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MachineStatusUpdate {
    private Long machineId;
    private MachineStatus status;
}
