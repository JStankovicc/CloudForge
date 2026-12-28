import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { User } from '../models';
import { environment } from '../../environments/environment';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  permissions: string[];
}

export interface AuthResponse {
  token: string;
}

export interface JwtPayload {
  firstName: string;
  lastName: string;
  userId: number;
  permissions: string[];
  email?: string;
  exp?: number;
  iat?: number;
  sub?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUser?: User;
  private apiUrl = environment.apiUrl;

  constructor(private router: Router, private http: HttpClient) {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      const user = this.decodeToken(savedToken);
      if (user && !this.isTokenExpired(savedToken)) {
        this.currentUser = user;
      } else {
        this.clearAuth();
      }
    }
  }

  private decodeToken(token: string, email?: string): User | null {
    try {
      const payload = this.getPayloadFromToken(token);
      if (!payload) return null;

      let permissions: string[] = [];
      if (payload.permissions) {
        if (Array.isArray(payload.permissions)) {
          permissions = payload.permissions.map(p => this.convertPermissionFormat(String(p)));
        } else if (typeof payload.permissions === 'string') {
          try {
            const parsed = JSON.parse(payload.permissions);
            permissions = Array.isArray(parsed)
              ? parsed.map(p => this.convertPermissionFormat(String(p)))
              : [this.convertPermissionFormat(String(payload.permissions))];
          } catch {
            permissions = [this.convertPermissionFormat(String(payload.permissions))];
          }
        }
      }

      return {
        id: payload.userId,
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email || email || '',
        password: '',
        permissions
      };
    } catch (error) {
      console.error('Failed to decode JWT token:', error);
      return null;
    }
  }

  private convertPermissionFormat(permission: string): string {
    return permission.toLowerCase();
  }

  private getPayloadFromToken(token: string): JwtPayload | null {
    try {
      const base64Url = token.split('.')[1];
      if (!base64Url) return null;

      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );

      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Failed to parse JWT payload:', error);
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = this.getPayloadFromToken(token);
      if (!payload || !payload.exp) return true;

      const expirationDate = new Date(payload.exp * 1000);
      return expirationDate < new Date();
    } catch {
      return true;
    }
  }

  login(email: string, password: string): Observable<boolean> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, {
      email,
      password
    }).pipe(
      tap((response: LoginResponse) => {
        const user = this.decodeToken(response.token, email);
        if (user) {
          this.currentUser = user;
          localStorage.setItem('token', response.token);
        }
      }),
      map((response: LoginResponse) => !!this.decodeToken(response.token, email))
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    const backendPermissions = request.permissions.map(p => p.toUpperCase());

    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, {
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      password: request.password,
      permissions: backendPermissions
    });
  }

  logout(): void {
    this.clearAuth();
    this.router.navigate(['/login']);
  }

  private clearAuth(): void {
    localStorage.removeItem('token');
    this.currentUser = undefined;
  }

  getUser(): User | undefined {
    if (this.currentUser) {
      return this.currentUser;
    }

    const token = this.getToken();
    if (token && !this.isTokenExpired(token)) {
      const user = this.decodeToken(token);
      if (user) {
        this.currentUser = user;
        return user;
      }
    }

    return undefined;
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  hasPermission(perm: string): boolean {
    const user = this.getUser();
    return user?.permissions.includes(perm) || false;
  }

  hasAnyPermission(perms: string[]): boolean {
    return perms.some(p => this.hasPermission(p));
  }

  getFirstAvailableRoute(): string {
    if (this.hasPermission('search_machines')) {
      return '/machines';
    }
    if (this.hasPermission('read_users')) {
      return '/users';
    }
    if (this.hasPermission('create_users')) {
      return '/create-user';
    }
    if (this.hasPermission('create_machine')) {
      return '/create-machine';
    }
    return '/without-permissions';
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) {
      return false;
    }
    return !!this.getUser();
  }
}
