package com.raf.nwp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateMachineRequest {
    @NotBlank(message = "Ime mašine je obavezno")
    @Pattern(regexp = ".*\\S.*", message = "Ime mašine ne može biti prazno ili sadržati samo razmake")
    private String name;
}

