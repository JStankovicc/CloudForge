package com.cloudforge.controller;

import com.cloudforge.annotation.RequiresPermission;
import com.cloudforge.dto.UpdateUserRequest;
import com.cloudforge.dto.UserListItemResponse;
import com.cloudforge.dto.UserResponse;
import com.cloudforge.model.Permission;
import com.cloudforge.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @RequiresPermission(Permission.READ_USERS)
    public ResponseEntity<List<UserListItemResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    @RequiresPermission(Permission.READ_USERS)
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PutMapping("/{id}")
    @RequiresPermission(Permission.UPDATE_USERS)
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request) {
        return ResponseEntity.ok(userService.updateUser(id, request));
    }

    @DeleteMapping("/{id}")
    @RequiresPermission(Permission.DELETE_USERS)
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
