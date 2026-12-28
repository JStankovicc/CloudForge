import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Machine, MachineStatus, ErrorMessage } from '../models';
import { environment } from '../../environments/environment';

export interface MachineResponse {
  id: number;
  name: string;
  status: MachineStatus;
  createdBy: number;
  active: boolean;
  createdAt: string;
}

export interface CreateMachineRequest {
  name: string;
}

export interface MachineSearchRequest {
  name?: string;
  status?: MachineStatus;
  createdBy?: number;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  size?: number;
}

export interface MachineOperationRequest {
  operation: 'START' | 'STOP' | 'RESTART';
  scheduledDate?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ErrorMessageResponse {
  id: number;
  date: string;
  machineId: number;
  machineName?: string;
  operation: 'START' | 'STOP' | 'RESTART';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class MachineService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  private mapMachineResponseToMachine(response: MachineResponse): Machine {
    return {
      id: response.id,
      name: response.name,
      status: response.status,
      createdBy: response.createdBy,
      active: response.active,
      createdAt: new Date(response.createdAt)
    };
  }

  private mapErrorMessageResponseToErrorMessage(response: ErrorMessageResponse): ErrorMessage {
    return {
      id: response.id,
      date: new Date(response.date),
      machineId: response.machineId,
      machineName: response.machineName,
      operation: response.operation,
      message: response.message
    };
  }

  getAll(page?: number, size?: number): Observable<PageResponse<Machine>> {
    let url = `${this.apiUrl}/machines`;
    const params: string[] = [];

    if (page !== undefined) {
      params.push(`page=${page}`);
    }
    if (size !== undefined) {
      params.push(`size=${size}`);
    }

    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    return this.http.get<PageResponse<MachineResponse>>(url, {
      headers: this.getHeaders()
    }).pipe(
      map((pageResponse: PageResponse<MachineResponse>) => ({
        content: pageResponse.content.map(m => this.mapMachineResponseToMachine(m)),
        page: pageResponse.page,
        size: pageResponse.size,
        totalElements: pageResponse.totalElements,
        totalPages: pageResponse.totalPages
      }))
    );
  }

  search(request: MachineSearchRequest): Observable<PageResponse<Machine>> {
    return this.http.post<PageResponse<MachineResponse>>(`${this.apiUrl}/machines/search`, request, {
      headers: this.getHeaders()
    }).pipe(
      map((pageResponse: PageResponse<MachineResponse>) => ({
        content: pageResponse.content.map(m => this.mapMachineResponseToMachine(m)),
        page: pageResponse.page,
        size: pageResponse.size,
        totalElements: pageResponse.totalElements,
        totalPages: pageResponse.totalPages
      }))
    );
  }

  create(request: CreateMachineRequest): Observable<Machine> {
    return this.http.post<MachineResponse>(`${this.apiUrl}/machines`, request, {
      headers: this.getHeaders()
    }).pipe(
      map((response: MachineResponse) => this.mapMachineResponseToMachine(response))
    );
  }

  private formatScheduledDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  start(id: number, scheduledDate?: Date): Observable<Machine> {
    const request: MachineOperationRequest = { operation: 'START' };
    if (scheduledDate) {
      request.scheduledDate = this.formatScheduledDate(scheduledDate);
    }

    return this.http.post<MachineResponse>(`${this.apiUrl}/machines/${id}/start`, request, {
      headers: this.getHeaders()
    }).pipe(
      map((response: MachineResponse) => this.mapMachineResponseToMachine(response))
    );
  }

  stop(id: number, scheduledDate?: Date): Observable<Machine> {
    const request: MachineOperationRequest = { operation: 'STOP' };
    if (scheduledDate) {
      request.scheduledDate = this.formatScheduledDate(scheduledDate);
    }

    return this.http.post<MachineResponse>(`${this.apiUrl}/machines/${id}/stop`, request, {
      headers: this.getHeaders()
    }).pipe(
      map((response: MachineResponse) => this.mapMachineResponseToMachine(response))
    );
  }

  restart(id: number, scheduledDate?: Date): Observable<Machine> {
    const request: MachineOperationRequest = { operation: 'RESTART' };
    if (scheduledDate) {
      request.scheduledDate = this.formatScheduledDate(scheduledDate);
    }

    return this.http.post<MachineResponse>(`${this.apiUrl}/machines/${id}/restart`, request, {
      headers: this.getHeaders()
    }).pipe(
      map((response: MachineResponse) => this.mapMachineResponseToMachine(response))
    );
  }

  destroy(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/machines/${id}`, {
      headers: this.getHeaders()
    });
  }

  getAllErrorMessages(): Observable<ErrorMessage[]> {
    return this.http.get<ErrorMessageResponse[]>(`${this.apiUrl}/machines/errors`, {
      headers: this.getHeaders()
    }).pipe(
      map((responses: ErrorMessageResponse[]) =>
        responses.map(response => this.mapErrorMessageResponseToErrorMessage(response))
      )
    );
  }

  getErrorMessages(machineId: number): Observable<ErrorMessage[]> {
    return this.http.get<ErrorMessageResponse[]>(`${this.apiUrl}/machines/${machineId}/errors`, {
      headers: this.getHeaders()
    }).pipe(
      map((responses: ErrorMessageResponse[]) =>
        responses.map(response => this.mapErrorMessageResponseToErrorMessage(response))
      )
    );
  }
}
