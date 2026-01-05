package com.raf.nwp.dto;

import com.raf.nwp.model.Permission;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateUserRequest {
    @Pattern(regexp = ".*\\S.*", message = "Ime ne može biti prazno ili sadržati samo razmake")
    private String firstName;

    @Pattern(regexp = ".*\\S.*", message = "Prezime ne može biti prazno ili sadržati samo razmake")
    private String lastName;

    @Size(min = 1, message = "Email ne može biti prazan")
    @Email(message = "Email mora biti validan")
    private String email;

    private String password;

    private List<Permission> permissions;
}

