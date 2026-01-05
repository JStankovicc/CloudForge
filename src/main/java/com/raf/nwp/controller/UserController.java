package com.raf.nwp.controller;

import com.raf.nwp.annotation.RequiresPermission;
import com.raf.nwp.dto.UpdateUserRequest;
import com.raf.nwp.dto.UserListItemResponse;
import com.raf.nwp.dto.UserResponse;
import com.raf.nwp.model.Permission;
import com.raf.nwp.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping
    @RequiresPermission(Permission.READ_USERS)
    public ResponseEntity<List<UserListItemResponse>> getAllUsers() {
        List<UserListItemResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    @RequiresPermission(Permission.READ_USERS)
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        UserResponse user = userService.getUserById(id);
        return ResponseEntity.ok(user);
    }

    @PutMapping("/{id}")
    @RequiresPermission(Permission.UPDATE_USERS)
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request) {
        UserResponse updatedUser = userService.updateUser(id, request);
        return ResponseEntity.ok(updatedUser);
    }

    @DeleteMapping("/{id}")
    @RequiresPermission(Permission.DELETE_USERS)
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}

