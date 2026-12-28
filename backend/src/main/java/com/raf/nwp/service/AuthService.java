package com.raf.nwp.service;

import com.raf.nwp.dto.AuthResponse;
import com.raf.nwp.dto.LoginRequest;
import com.raf.nwp.dto.RegisterRequest;
import com.raf.nwp.model.User;
import com.raf.nwp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email već postoji");
        }

        User user = new User();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPassword(request.getPassword());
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

        String token = jwtService.generateToken(user.getFirstName(), user.getLastName(), user.getId(), permissions);

        return new AuthResponse(token);
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Neispravan email ili lozinka"));

        if (!user.getPassword().equals(request.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Neispravan email ili lozinka");
        }

        List<String> permissions = user.getPermissions().stream()
                .map(Enum::name)
                .collect(Collectors.toList());

        String token = jwtService.generateToken(user.getFirstName(), user.getLastName(), user.getId(), permissions);

        return new AuthResponse(token);
    }
}
