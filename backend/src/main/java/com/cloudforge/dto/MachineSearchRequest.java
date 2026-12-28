package com.cloudforge.dto;

import com.cloudforge.model.MachineStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MachineSearchRequest {
    private String name;
    private MachineStatus status;
    private Long createdBy;
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateFrom;
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateTo;
    private Integer page = 0;
    private Integer size = 10;
}
