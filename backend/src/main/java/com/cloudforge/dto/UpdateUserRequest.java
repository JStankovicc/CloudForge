package com.cloudforge.dto;

import com.cloudforge.model.Permission;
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
    @Pattern(regexp = ".*\\S.*", message = "First name cannot be empty or whitespace only")
    private String firstName;

    @Pattern(regexp = ".*\\S.*", message = "Last name cannot be empty or whitespace only")
    private String lastName;

    @Size(min = 1, message = "Email cannot be empty")
    @Email(message = "Email must be valid")
    private String email;

    private String password;

    private List<Permission> permissions;
}
