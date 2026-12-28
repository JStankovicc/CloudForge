package com.raf.nwp.dto;

import com.raf.nwp.model.MachineStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MachineResponse {
    private Long id;
    private String name;
    private MachineStatus status;
    private Long createdBy;
    private Boolean active;
    private LocalDateTime createdAt;
}

