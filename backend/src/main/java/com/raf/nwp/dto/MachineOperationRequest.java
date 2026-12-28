package com.raf.nwp.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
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
    
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm")
    private LocalDateTime scheduledDate;
}

