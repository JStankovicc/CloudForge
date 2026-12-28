import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
// @ts-ignore
import * as SockJS from 'sockjs-client';
import { CompatClient, Stomp } from '@stomp/stompjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface MachineStatusUpdate {
  machineId: number;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private stompClient: CompatClient | null = null;
  private connected = false;
  private statusUpdateSubject = new Subject<MachineStatusUpdate>();
  public statusUpdates$: Observable<MachineStatusUpdate> = this.statusUpdateSubject.asObservable();
  private subscribedMachineIds: Set<number> = new Set();

  private readonly wsUrl = environment.wsUrl;

  constructor(private authService: AuthService) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.connected && this.stompClient?.connected) {
        resolve();
        return;
      }

      const token = this.authService.getToken();
      if (!token) {
        reject(new Error('No authentication token available'));
        return;
      }

      try {
        const socketFactory = () => {
          const socket = new SockJS(this.wsUrl);
          socket.onclose = () => {
            this.connected = false;
          };
          return socket;
        };

        this.stompClient = Stomp.over(socketFactory);
        this.stompClient.debug = () => {};

        const headers: any = {
          Authorization: `Bearer ${token}`
        };

        this.stompClient.connect(headers, () => {
          this.connected = true;
          this.subscribeToStatusUpdates();
          resolve();
        }, (error: any) => {
          this.connected = false;
          reject(new Error('WebSocket connection error: ' + (error?.message || error)));
        });
      } catch (error: any) {
        this.connected = false;
        reject(new Error('Failed to create WebSocket connection: ' + (error?.message || error)));
      }
    });
  }

  disconnect(): void {
    if (this.stompClient != null && this.stompClient.connected) {
      this.stompClient.disconnect(() => {});
    }
    this.connected = false;
    this.subscribedMachineIds.clear();
  }

  private subscribeToStatusUpdates(): void {
    if (!this.stompClient?.connected) {
      return;
    }

    this.stompClient.subscribe('/topic/machine-status', (message: any) => {
      try {
        const update: MachineStatusUpdate = JSON.parse(message.body);
        this.statusUpdateSubject.next(update);
      } catch (error) {
        console.error('Error parsing WebSocket status update:', error);
      }
    });
  }

  subscribeToMachines(machineIds: number[]): void {
    if (!this.stompClient?.connected || machineIds.length === 0) {
      return;
    }

    this.stompClient.send('/app/subscribe-machines', {}, JSON.stringify({ machineIds }));
    machineIds.forEach(id => this.subscribedMachineIds.add(id));
  }

  unsubscribeFromMachines(machineIds: number[]): void {
    if (!this.stompClient?.connected || machineIds.length === 0) {
      return;
    }

    this.stompClient.send('/app/unsubscribe-machines', {}, JSON.stringify({ machineIds }));
    machineIds.forEach(id => this.subscribedMachineIds.delete(id));
  }

  isConnected(): boolean {
    return this.connected && (this.stompClient?.connected || false);
  }
}
