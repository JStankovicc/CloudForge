package com.raf.nwp.dto;

import com.raf.nwp.model.MachineOperation;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MachineOperationRequest {
    @NotNull(message = "Operacija je obavezna")
    private MachineOperation operation;
    private LocalDateTime scheduledDate;
}

