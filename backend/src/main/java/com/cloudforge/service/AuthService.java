package com.cloudforge.service;

import com.cloudforge.dto.AuthResponse;
import com.cloudforge.dto.LoginRequest;
import com.cloudforge.dto.RegisterRequest;
import com.cloudforge.model.User;
import com.cloudforge.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email already exists");
        }

        User user = new User();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setEmail(request.getEmail());
        if (request.getPermissions() != null) {
            user.setPermissions(new HashSet<>(request.getPermissions()));
        } else {
            user.setPermissions(new HashSet<>());
        }

        user = userRepository.save(user);

        List<String> permissions = user.getPermissions().stream()
                .map(Enum::name)
                .collect(Collectors.toList());

        String token = jwtService.generateToken(
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getId(),
                permissions
        );

        return new AuthResponse(token);
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        List<String> permissions = user.getPermissions().stream()
                .map(Enum::name)
                .collect(Collectors.toList());

        String token = jwtService.generateToken(
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getId(),
                permissions
        );

        return new AuthResponse(token);
    }
}
