import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
// @ts-ignore
import * as SockJS from 'sockjs-client';
import { CompatClient, Stomp } from '@stomp/stompjs';
import { AuthService } from './auth.service';

export interface MachineStatusUpdate {
  machineId: number;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  // @ts-ignore
  private stompClient: CompatClient | null = null;
  private connected = false;
  private statusUpdateSubject = new Subject<MachineStatusUpdate>();
  public statusUpdates$: Observable<MachineStatusUpdate> = this.statusUpdateSubject.asObservable();
  private subscribedMachineIds: Set<number> = new Set();

  private readonly wsUrl = 'http://localhost:8080/api/ws';

  constructor(private authService: AuthService) {
    console.log('[WebSocket] Service initialized');
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.connected && this.stompClient?.connected) {
        console.log('[WebSocket] Already connected');
        resolve();
        return;
      }

      const token = this.authService.getToken();
      if (!token) {
        console.error('[WebSocket] No token available');
        reject(new Error('No authentication token available'));
        return;
      }

      const wsUrlWithToken = `${this.wsUrl}?jwt=${token}`;
      console.log('[WebSocket] Connecting to', wsUrlWithToken);
      
      try {
        const socketFactory = () => {
          const socket = new SockJS(wsUrlWithToken);
          
          socket.onopen = () => {
            console.log('[WebSocket] SockJS connection opened');
          };
          
          socket.onclose = (event: any) => {
            console.log('[WebSocket] SockJS connection closed', event);
            this.connected = false;
          };
          
          socket.onerror = (error: any) => {
            console.error('[WebSocket] SockJS error:', error);
          };
          
          return socket;
        };
        
        this.stompClient = Stomp.over(socketFactory);
        
        this.stompClient.debug = (str: string) => {
          console.log('[WebSocket STOMP]', str);
        };

        const headers: any = {
          Authorization: `Bearer ${token}`
        };

        this.stompClient.connect(headers, (frame: any) => {
          console.log('[WebSocket] Connected successfully:', frame);
          this.connected = true;
          this.subscribeToStatusUpdates();
          resolve();
        }, (error: any) => {
          console.error('[WebSocket] STOMP connection error:', error);
          this.connected = false;
          reject(new Error('WebSocket connection error: ' + (error.message || error)));
        });
      } catch (error: any) {
        console.error('[WebSocket] Failed to create SockJS connection:', error);
        this.connected = false;
        reject(new Error('Failed to create WebSocket connection: ' + (error.message || error)));
      }
    });
  }

  disconnect(): void {
    if (this.stompClient != null && this.stompClient.connected) {
      console.log('[WebSocket] Disconnecting');
      this.stompClient.disconnect(() => {
        console.log('[WebSocket] Disconnected');
      });
      this.connected = false;
    }

    this.subscribedMachineIds.clear();
  }

  private subscribeToStatusUpdates(): void {
    if (!this.stompClient?.connected) {
      console.error('[WebSocket] Cannot subscribe - not connected');
      return;
    }

    console.log('[WebSocket] Subscribing to /topic/machine-status');
    this.stompClient.subscribe('/topic/machine-status', (message: any) => {
      try {
        const update: MachineStatusUpdate = JSON.parse(message.body);
        console.log('[WebSocket] Received status update:', update);
        this.statusUpdateSubject.next(update);
      } catch (error) {
        console.error('[WebSocket] Error parsing status update:', error);
      }
    });
  }

  subscribeToMachines(machineIds: number[]): void {
    if (!this.stompClient?.connected) {
      console.error('[WebSocket] Cannot subscribe to machines - not connected');
      return;
    }

    if (machineIds.length === 0) {
      console.log('[WebSocket] No machines to subscribe to');
      return;
    }

    console.log('[WebSocket] Subscribing to machines:', machineIds);
    
    const request = {
      machineIds: machineIds
    };

    this.stompClient.send('/app/subscribe-machines', {}, JSON.stringify(request));

    machineIds.forEach(id => this.subscribedMachineIds.add(id));
  }

  unsubscribeFromMachines(machineIds: number[]): void {
    if (!this.stompClient?.connected) {
      console.error('[WebSocket] Cannot unsubscribe from machines - not connected');
      return;
    }

    if (machineIds.length === 0) {
      return;
    }

    console.log('[WebSocket] Unsubscribing from machines:', machineIds);
    
    const request = {
      machineIds: machineIds
    };

    this.stompClient.send('/app/unsubscribe-machines', {}, JSON.stringify(request));

    machineIds.forEach(id => this.subscribedMachineIds.delete(id));
  }

  isConnected(): boolean {
    return this.connected && (this.stompClient?.connected || false);
  }
}

