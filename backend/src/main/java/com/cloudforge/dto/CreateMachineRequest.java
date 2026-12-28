package com.cloudforge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateMachineRequest {
    @NotBlank(message = "Machine name is required")
    @Pattern(regexp = ".*\\S.*", message = "Machine name cannot be empty or whitespace only")
    private String name;
}
