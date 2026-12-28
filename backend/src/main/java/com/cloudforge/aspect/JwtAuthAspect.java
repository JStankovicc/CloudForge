package com.cloudforge.aspect;

import com.cloudforge.annotation.RequiresPermission;
import com.cloudforge.model.Permission;
import com.cloudforge.service.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Aspect
@Component
public class JwtAuthAspect {

    @Autowired
    private JwtService jwtService;

    @Around("@annotation(com.cloudforge.annotation.RequiresPermission) || @within(com.cloudforge.annotation.RequiresPermission)")
    public Object authenticateAndAuthorize(ProceedingJoinPoint joinPoint) throws Throwable {
        HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                .getRequest();

        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing JWT token");
        }

        String token = authHeader.substring(7);

        if (!jwtService.validateToken(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired JWT token");
        }

        List<String> userPermissions = jwtService.extractPermissions(token);
        if (userPermissions == null) {
            userPermissions = List.of();
        }

        RequiresPermission annotation = getRequiresPermissionAnnotation(joinPoint);
        if (annotation != null && annotation.value().length > 0) {
            Permission[] requiredPermissions = annotation.value();
            boolean requireAll = annotation.requireAll();

            Set<String> userPermissionSet = userPermissions.stream()
                    .map(String::toUpperCase)
                    .collect(Collectors.toSet());

            boolean hasPermission;
            if (requireAll) {
                hasPermission = Arrays.stream(requiredPermissions)
                        .allMatch(perm -> userPermissionSet.contains(perm.name()));
            } else {
                hasPermission = Arrays.stream(requiredPermissions)
                        .anyMatch(perm -> userPermissionSet.contains(perm.name()));
            }

            if (!hasPermission) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to access this resource");
            }
        }

        String firstName = jwtService.extractFirstName(token);
        String lastName = jwtService.extractLastName(token);
        String fullName = jwtService.extractFullName(token);
        String email = jwtService.extractEmail(token);
        Long userId = jwtService.extractUserId(token);

        request.setAttribute("firstName", firstName);
        request.setAttribute("lastName", lastName);
        request.setAttribute("fullName", fullName);
        request.setAttribute("email", email);
        request.setAttribute("userId", userId);
        request.setAttribute("permissions", userPermissions);

        return joinPoint.proceed();
    }

    private RequiresPermission getRequiresPermissionAnnotation(ProceedingJoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();

        RequiresPermission methodAnnotation = method.getAnnotation(RequiresPermission.class);
        if (methodAnnotation != null) {
            return methodAnnotation;
        }

        return joinPoint.getTarget().getClass().getAnnotation(RequiresPermission.class);
    }
}
