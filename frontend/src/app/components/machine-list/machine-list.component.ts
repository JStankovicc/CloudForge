import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { UserService } from '../../services/user.service';
import { WebSocketService } from '../../services/websocket.service';
import { Machine, MachineStatus, User } from '../../models';

@Component({
  selector: 'app-machine-list',
  templateUrl: './machine-list.component.html',
  styleUrls: ['./machine-list.component.css']
})
export class MachineListComponent implements OnInit, OnDestroy {
  machines: Machine[] = [];
  users: User[] = [];
  usersMap: { [key: number]: User } = {};

  searchName = '';
  selectedStatus = '';
  dateFrom = '';
  dateTo = '';

  MachineStatus = MachineStatus;
  availableStatuses = Object.values(MachineStatus);

  operationInProgress: { [key: number]: boolean } = {};
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;

  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;

  showScheduleForm = false;
  selectedMachine?: Machine;
  scheduleDate = '';
  scheduleTime = '';
  scheduleOperation: 'START' | 'STOP' | 'RESTART' = 'START';
  scheduleError: string | null = null;

  private statusUpdateSubscription?: Subscription;
  private previousMachineIds: Set<number> = new Set();

  constructor(
    public auth: AuthService,
    private machineService: MachineService,
    private userService: UserService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit(): void {
    this.connectWebSocket();
    this.loadMachines();
    if (this.hasAllPermissions()) {
      this.loadUsers();
    }
  }

  ngOnDestroy(): void {
    this.disconnectWebSocket();
  }

  private connectWebSocket(): void {
    this.webSocketService.connect().then(() => {
      this.subscribeToStatusUpdates();
      if (this.machines.length > 0) {
        this.updateWebSocketSubscription();
      }
    }).catch((err) => {
      console.error('Failed to connect WebSocket:', err);
    });
  }

  private disconnectWebSocket(): void {
    if (this.statusUpdateSubscription) {
      this.statusUpdateSubscription.unsubscribe();
    }
    const currentMachineIds = this.machines.map(m => m.id);
    if (currentMachineIds.length > 0) {
      this.webSocketService.unsubscribeFromMachines(currentMachineIds);
    }
    this.webSocketService.disconnect();
  }

  private subscribeToStatusUpdates(): void {
    if (this.statusUpdateSubscription) {
      this.statusUpdateSubscription.unsubscribe();
    }
    this.statusUpdateSubscription = this.webSocketService.statusUpdates$.subscribe(
      (update) => {
        const machine = this.machines.find(m => m.id === update.machineId);
        if (machine) {
          machine.status = update.status as MachineStatus;
          if (machine.status === MachineStatus.RUNNING || machine.status === MachineStatus.STOPPED) {
            this.operationInProgress[update.machineId] = false;
          }
        }
      }
    );
  }

  private updateWebSocketSubscription(): void {
    const currentMachineIds = new Set(this.machines.map(m => m.id));
    const previousIds = this.previousMachineIds;

    const toUnsubscribe = Array.from(previousIds).filter(id => !currentMachineIds.has(id));
    const toSubscribe = Array.from(currentMachineIds).filter(id => !previousIds.has(id));

    if (toUnsubscribe.length > 0) {
      this.webSocketService.unsubscribeFromMachines(toUnsubscribe);
    }
    if (toSubscribe.length > 0) {
      this.webSocketService.subscribeToMachines(toSubscribe);
    }

    this.previousMachineIds = new Set(currentMachineIds);
  }

  loadUsers(): void {
    this.userService.getAll().subscribe({
      next: (users) => {
        this.users = users;
        this.usersMap = {};
        users.forEach(user => {
          this.usersMap[user.id] = user;
        });
      },
      error: (err) => {
        console.error('Failed to load users:', err);
      }
    });
  }

  getUserById(userId: number): User | undefined {
    return this.usersMap[userId];
  }

  loadMachines(): void {
    this.loading = true;
    this.error = null;

    const user = this.auth.getUser();
    if (!user) {
      this.loading = false;
      return;
    }

    const searchRequest: any = {
      page: this.currentPage,
      size: this.pageSize
    };

    if (!this.hasAllPermissions()) {
      searchRequest.createdBy = user.id;
    }
    if (this.searchName.trim()) {
      searchRequest.name = this.searchName.trim();
    }
    if (this.selectedStatus) {
      searchRequest.status = this.selectedStatus as MachineStatus;
    }
    if (this.dateFrom) {
      searchRequest.dateFrom = this.dateFrom;
    }
    if (this.dateTo) {
      searchRequest.dateTo = this.dateTo;
    }

    this.machineService.search(searchRequest).subscribe({
      next: (pageResponse) => {
        this.machines = pageResponse.content;
        this.totalElements = pageResponse.totalElements;
        this.totalPages = pageResponse.totalPages;
        this.loading = false;

        if (this.webSocketService.isConnected()) {
          this.updateWebSocketSubscription();
        }
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load machines.';
        this.loading = false;
      }
    });
  }

  hasAllPermissions(): boolean {
    return this.auth.hasPermission('admin_all_machines');
  }

  isTransitioning(machine: Machine): boolean {
    return machine.status === MachineStatus.STARTING ||
           machine.status === MachineStatus.STOPPING ||
           machine.status === MachineStatus.RESTARTING;
  }

  countByStatus(status: MachineStatus): number {
    return this.machines.filter(m => m.status === status).length;
  }

  countTransitioning(): number {
    return this.machines.filter(m => this.isTransitioning(m)).length;
  }

  getPermittedOperations(): ('START' | 'STOP' | 'RESTART')[] {
    const ops: ('START' | 'STOP' | 'RESTART')[] = [];
    if (this.auth.hasPermission('start_machine')) ops.push('START');
    if (this.auth.hasPermission('stop_machine')) ops.push('STOP');
    if (this.auth.hasPermission('restart_machine')) ops.push('RESTART');
    return ops;
  }

  canScheduleAnyOperation(): boolean {
    return this.getPermittedOperations().length > 0;
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.loadMachines();
  }

  clearFilters(): void {
    this.searchName = '';
    this.selectedStatus = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 0;
    this.loadMachines();
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadMachines();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadMachines();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadMachines();
    }
  }

  changePageSize(newSize: number): void {
    this.pageSize = Number(newSize);
    this.currentPage = 0;
    this.loadMachines();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(0, this.currentPage - Math.floor(maxPagesToShow / 2));
    const endPage = Math.min(this.totalPages - 1, startPage + maxPagesToShow - 1);

    if (endPage - startPage < maxPagesToShow - 1) {
      startPage = Math.max(0, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  }

  getStartIndex(): number {
    return this.currentPage * this.pageSize + 1;
  }

  getEndIndex(): number {
    return Math.min((this.currentPage + 1) * this.pageSize, this.totalElements);
  }

  startMachine(id: number): void {
    this.executeImmediateOperation(id, this.machineService.start(id), MachineStatus.STARTING, 'Start');
  }

  stopMachine(id: number): void {
    this.executeImmediateOperation(id, this.machineService.stop(id), MachineStatus.STOPPING, 'Stop');
  }

  restartMachine(id: number): void {
    this.executeImmediateOperation(id, this.machineService.restart(id), MachineStatus.RESTARTING, 'Restart');
  }

  private executeImmediateOperation(
    id: number,
    obs$: any,
    expectedStatus: MachineStatus,
    label: string
  ): void {
    this.error = null;
    this.successMessage = null;
    this.operationInProgress[id] = true;

    obs$.subscribe({
      next: (updated: Machine) => {
        const machine = this.machines.find(m => m.id === id);
        if (machine) {
          machine.status = updated?.status || expectedStatus;
        }
        this.successMessage = `${label} operation initiated for machine #${id}.`;
      },
      error: (err: any) => {
        this.operationInProgress[id] = false;
        this.error = err.error?.message || `Failed to ${label.toLowerCase()} machine #${id}.`;
      }
    });
  }

  destroyMachine(id: number): void {
    if (!confirm('Are you sure you want to destroy this machine?')) {
      return;
    }

    this.error = null;
    this.successMessage = null;
    this.operationInProgress[id] = true;

    this.machineService.destroy(id).subscribe({
      next: () => {
        this.operationInProgress[id] = false;
        this.successMessage = `Machine #${id} has been destroyed.`;
        this.loadMachines();
      },
      error: (err) => {
        this.operationInProgress[id] = false;
        this.error = err.error?.message || 'Machine must be stopped before it can be destroyed.';
      }
    });
  }

  scheduleMachine(machine: Machine): void {
    const permitted = this.getPermittedOperations();
    if (permitted.length === 0) {
      return;
    }
    this.selectedMachine = machine;
    this.scheduleOperation = permitted[0];
    this.scheduleDate = '';
    this.scheduleTime = '';
    this.scheduleError = null;
    this.showScheduleForm = true;
  }

  closeScheduleForm(): void {
    this.showScheduleForm = false;
    this.selectedMachine = undefined;
    this.scheduleError = null;
  }

  confirmSchedule(): void {
    if (!this.scheduleDate || !this.scheduleTime || !this.selectedMachine) {
      this.scheduleError = 'Please select both a date and a time.';
      return;
    }

    const scheduledDateTime = new Date(`${this.scheduleDate}T${this.scheduleTime}`);
    if (scheduledDateTime <= new Date()) {
      this.scheduleError = 'Scheduled date and time must be in the future.';
      return;
    }

    this.scheduleError = null;
    this.error = null;
    this.successMessage = null;
    const machineId = this.selectedMachine.id;
    const machineName = this.selectedMachine.name;
    const operation = this.scheduleOperation;

    let operation$;
    switch (operation) {
      case 'START':
        operation$ = this.machineService.start(machineId, scheduledDateTime);
        break;
      case 'STOP':
        operation$ = this.machineService.stop(machineId, scheduledDateTime);
        break;
      case 'RESTART':
        operation$ = this.machineService.restart(machineId, scheduledDateTime);
        break;
    }

    operation$.subscribe({
      next: () => {
        this.successMessage = `Scheduled ${operation} for ${machineName} at ${scheduledDateTime.toLocaleString()}.`;
        this.closeScheduleForm();
      },
      error: (err) => {
        this.scheduleError = err.error?.message || 'Failed to schedule operation. Please try again.';
      }
    });
  }
}
