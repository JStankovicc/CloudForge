package com.raf.nwp.config;

import com.raf.nwp.model.Permission;
import com.raf.nwp.model.User;
import com.raf.nwp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Override
    public void run(String... args) throws Exception {
        // User 1: Jovan Stanković
        if (!userRepository.existsByEmail("jovan@raf.rs")) {
            User jovan = new User();
            jovan.setFirstName("Jovan");
            jovan.setLastName("Stanković");
            jovan.setEmail("jovan@raf.rs");
            jovan.setPassword("123");
            Set<Permission> jovanPermissions = new HashSet<>();
            jovanPermissions.add(Permission.READ_USERS);
            jovanPermissions.add(Permission.CREATE_USERS);
            jovanPermissions.add(Permission.UPDATE_USERS);
            jovanPermissions.add(Permission.DELETE_USERS);
            jovanPermissions.add(Permission.SEARCH_MACHINES);
            jovanPermissions.add(Permission.START_MACHINE);
            jovanPermissions.add(Permission.STOP_MACHINE);
            jovanPermissions.add(Permission.RESTART_MACHINE);
            jovanPermissions.add(Permission.CREATE_MACHINE);
            jovanPermissions.add(Permission.DESTROY_MACHINE);
            jovanPermissions.add(Permission.ADMIN_ALL_MACHINES);
            jovan.setPermissions(jovanPermissions);
            userRepository.save(jovan);
        }

        // User 2: Petar Petrović
        if (!userRepository.existsByEmail("petar@raf.rs")) {
            User petar = new User();
            petar.setFirstName("Petar");
            petar.setLastName("Petrović");
            petar.setEmail("petar@raf.rs");
            petar.setPassword("123");
            Set<Permission> petarPermissions = new HashSet<>();
            petarPermissions.add(Permission.SEARCH_MACHINES);
            petarPermissions.add(Permission.START_MACHINE);
            petarPermissions.add(Permission.STOP_MACHINE);
            petarPermissions.add(Permission.RESTART_MACHINE);
            petarPermissions.add(Permission.CREATE_MACHINE);
            petarPermissions.add(Permission.DESTROY_MACHINE);
            petar.setPermissions(petarPermissions);
            userRepository.save(petar);
        }

        // User 3: Marko Marković
        if (!userRepository.existsByEmail("marko@raf.rs")) {
            User marko = new User();
            marko.setFirstName("Marko");
            marko.setLastName("Marković");
            marko.setEmail("marko@raf.rs");
            marko.setPassword("123");
            marko.setPermissions(new HashSet<>());
            userRepository.save(marko);
        }
    }
}
