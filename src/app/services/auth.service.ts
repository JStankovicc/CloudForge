import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { User } from '../models';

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
  permissions: string[]; // Backend očekuje List<Permission>, šaljemo kao string[]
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
  private apiUrl = 'http://localhost:8080/api';

  constructor(private router: Router, private http: HttpClient) {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      const user = this.decodeToken(savedToken);
      if (user && !this.isTokenExpired(savedToken)) {
        this.currentUser = user;
      } else {
        // Token je istekao ili nije validan
        this.clearAuth();
      }
    }
  }

  private decodeToken(token: string, email?: string): User | null {
    try {
      const payload = this.getPayloadFromToken(token);
      if (!payload) return null;

      // Konvertujemo permissions iz tokena (UPDATE_USERS) u format aplikacije (update_users)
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
        email: payload.email || email || '', // Email iz tokena ili prosleđeni email
        password: '', // Password se ne čuva
        permissions: permissions
      };
    } catch (error) {
      console.error('Greška pri dekodovanju tokena:', error);
      return null;
    }
  }

  private convertPermissionFormat(permission: string): string {
    // Konvertujemo "UPDATE_USERS" u "update_users"
    // Jednostavno konvertujemo u lowercase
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
      console.error('Greška pri parsiranju tokena:', error);
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = this.getPayloadFromToken(token);
      if (!payload || !payload.exp) return true;

      const expirationDate = new Date(payload.exp * 1000);
      return expirationDate < new Date();
    } catch (error) {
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
      map((response: LoginResponse) => {
        const user = this.decodeToken(response.token, email);
        return !!user;
      }),
      catchError(() => {
        return of(false);
      })
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    // Konvertujemo permissions iz lowercase (read_users) u uppercase (READ_USERS) za backend
    const backendPermissions = request.permissions.map(p => p.toUpperCase());
    
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, {
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      password: request.password,
      permissions: backendPermissions
    });
  }

  logout() {
    this.clearAuth();
    window.location.href = '/login';
  }

  private clearAuth() {
    localStorage.removeItem('token');
    this.currentUser = undefined;
  }

  getUser(): User | undefined {
    // Ako imamo currentUser u memoriji, vrati ga
    if (this.currentUser) {
      return this.currentUser;
    }
    
    // Inače dekoduj iz tokena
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

  hasPermission(perm: string) {
    const user = this.getUser();
    return user?.permissions.includes(perm) || false;
  }

  isLoggedIn() {
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) {
      return false;
    }
    return !!this.getUser();
  }
}
