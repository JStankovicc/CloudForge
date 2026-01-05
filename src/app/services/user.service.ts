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
  permissions?: string[]; // Opciono, za detalje korisnika
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password?: string; // Opciono, ako se ne šalje, ne menja se
  permissions: string[]; // Backend očekuje List<Permission>
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Konvertujemo UserListItemResponse u User format (za listu)
  private mapUserListItemToUser(response: UserListItemResponse): User {
    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      password: '', // Password se ne vraća iz backend-a
      permissions: [] // Permissions nisu uključene u listu
    };
  }

  // Konvertujemo UserResponse u User format (za detalje)
  private mapUserResponseToUser(response: UserResponse): User {
    // Konvertujemo permissions iz backend formata (READ_USERS) u frontend format (read_users)
    const permissions = response.permissions 
      ? response.permissions.map(p => p.toLowerCase())
      : [];
    
    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      password: '', // Password se ne vraća iz backend-a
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
    // Pokušavamo direktno da dobijemo korisnika po ID-u
    // Ako endpoint ne postoji, koristimo getAll i filtrirati
    return this.http.get<UserResponse>(`${this.apiUrl}/users/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      map((response: UserResponse) => this.mapUserResponseToUser(response)),
      catchError(() => {
        // Fallback: ako endpoint ne postoji, koristimo getAll i filtrirati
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
    // Konvertujemo permissions iz lowercase (read_users) u uppercase (READ_USERS) za backend
    const backendPermissions = request.permissions.map(p => p.toUpperCase());
    
    const updateRequest = {
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      permissions: backendPermissions
    };

    // Ako je password prosleđen, dodajemo ga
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
