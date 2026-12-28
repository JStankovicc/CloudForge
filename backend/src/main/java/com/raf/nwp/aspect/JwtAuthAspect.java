package com.raf.nwp.aspect;

import com.raf.nwp.annotation.RequiresPermission;
import com.raf.nwp.model.Permission;
import com.raf.nwp.service.JwtService;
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

    @Around("@annotation(com.raf.nwp.annotation.RequiresPermission) || @within(com.raf.nwp.annotation.RequiresPermission)")
    public Object authenticateAndAuthorize(ProceedingJoinPoint joinPoint) throws Throwable {
        HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                .getRequest();

        String authHeader = request.getHeader("Authorization");
        
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Nedostaje JWT token");
        }

        String token = authHeader.substring(7);

        if (!jwtService.validateToken(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Nevažeći ili istekao JWT token");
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
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nemate dozvolu za pristup ovom resursu");
            }
        }

        String firstName = jwtService.extractFirstName(token);
        String lastName = jwtService.extractLastName(token);
        String fullName = jwtService.extractFullName(token);
        Long userId = jwtService.extractUserId(token);

        request.setAttribute("firstName", firstName);
        request.setAttribute("lastName", lastName);
        request.setAttribute("fullName", fullName);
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

        RequiresPermission classAnnotation = joinPoint.getTarget().getClass().getAnnotation(RequiresPermission.class);
        return classAnnotation;
    }
}
