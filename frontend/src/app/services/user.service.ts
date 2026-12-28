import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../models';
import { environment } from '../../environments/environment';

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
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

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
      permissions
    };
  }

  getAll(): Observable<User[]> {
    return this.http.get<UserListItemResponse[]>(`${this.apiUrl}/users`, {
      headers: this.getHeaders()
    }).pipe(
      map((responses: UserListItemResponse[]) =>
        responses.map(response => this.mapUserListItemToUser(response))
      )
    );
  }

  getById(id: number): Observable<User> {
    return this.http.get<UserResponse>(`${this.apiUrl}/users/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      map((response: UserResponse) => this.mapUserResponseToUser(response))
    );
  }

  update(id: number, request: UpdateUserRequest): Observable<User> {
    const backendPermissions = request.permissions.map(p => p.toUpperCase());

    const updateRequest: any = {
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      permissions: backendPermissions
    };

    if (request.password) {
      updateRequest.password = request.password;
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
