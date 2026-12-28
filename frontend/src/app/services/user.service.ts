import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { User } from '../models';
import { AuthService } from './auth.service';

export interface UserListItemResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  permissions?: string[];
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  permissions: string[];
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  private mapUserListItemToUser(response: UserListItemResponse): User {
    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      password: '',
      permissions: []
    };
  }

  private mapUserResponseToUser(response: UserResponse): User {
    const permissions = response.permissions 
      ? response.permissions.map(p => p.toLowerCase())
      : [];
    
    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      password: '',
      permissions: permissions
    };
  }

  getAll(): Observable<User[]> {
    return this.http.get<UserListItemResponse[]>(`${this.apiUrl}/users`, {
      headers: this.getHeaders()
    }).pipe(
      map((responses: UserListItemResponse[]) => {
        return responses.map(response => this.mapUserListItemToUser(response));
      })
    );
  }

  getById(id: number): Observable<User> {
    return this.http.get<UserResponse>(`${this.apiUrl}/users/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      map((response: UserResponse) => this.mapUserResponseToUser(response)),
      catchError(() => {
        return this.getAll().pipe(
          map((users: User[]) => {
            const user = users.find(u => u.id === id);
            if (!user) {
              throw new Error(`Korisnik sa ID ${id} nije pronađen`);
            }
            return user;
          })
        );
      })
    );
  }

  update(id: number, request: UpdateUserRequest): Observable<User> {
    const backendPermissions = request.permissions.map(p => p.toUpperCase());
    
    const updateRequest = {
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      permissions: backendPermissions
    };

    if (request.password) {
      (updateRequest as any).password = request.password;
    }

    return this.http.put<UserResponse>(`${this.apiUrl}/users/${id}`, updateRequest, {
      headers: this.getHeaders()
    }).pipe(
      map((response: UserResponse) => this.mapUserResponseToUser(response))
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${id}`, {
      headers: this.getHeaders()
    });
  }
}
