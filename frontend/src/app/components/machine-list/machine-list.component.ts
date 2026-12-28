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
  selectedStatuses: MachineStatus[] = [];
  dateFrom = '';
  dateTo = '';
  
  MachineStatus = MachineStatus;
  availableStatuses = Object.values(MachineStatus).filter(
    status => status !== MachineStatus.STARTING && 
              status !== MachineStatus.STOPPING && 
              status !== MachineStatus.RESTARTING
  );
  
  operationInProgress: { [key: number]: boolean } = {};
  loading = false;
  error: string | null = null;
  
  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;
  
  showScheduleForm = false;
  selectedMachine?: Machine;
  scheduleDate = '';
  scheduleTime = '';
  scheduleOperation: 'START' | 'STOP' | 'RESTART' = 'START';

  private statusUpdateSubscription?: Subscription;
  private previousMachineIds: Set<number> = new Set();

  constructor(
    public auth: AuthService,
    private machineService: MachineService,
    private userService: UserService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit() {
    this.connectWebSocket();
    this.loadMachines();
    if (this.hasAllPermissions()) {
      this.loadUsers();
    }
  }

  ngOnDestroy() {
    this.disconnectWebSocket();
  }

  private connectWebSocket() {
    this.webSocketService.connect().then(() => {
      console.log('[MachineList] WebSocket connected');
      this.subscribeToStatusUpdates();
    }).catch((error) => {
      console.error('[MachineList] Failed to connect WebSocket:', error);
    });
  }

  private disconnectWebSocket() {
    if (this.statusUpdateSubscription) {
      this.statusUpdateSubscription.unsubscribe();
    }
    const currentMachineIds = this.machines.map(m => m.id);
    if (currentMachineIds.length > 0) {
      this.webSocketService.unsubscribeFromMachines(currentMachineIds);
    }
    this.webSocketService.disconnect();
    console.log('[MachineList] WebSocket disconnected');
  }

  private subscribeToStatusUpdates() {
    this.statusUpdateSubscription = this.webSocketService.statusUpdates$.subscribe(
      (update) => {
        console.log('[MachineList] Status update received:', update);
        const machine = this.machines.find(m => m.id === update.machineId);
        if (machine) {
          machine.status = update.status as MachineStatus;
          console.log('[MachineList] Updated machine', update.machineId, 'status to', update.status);
        }
      }
    );
  }

  private updateWebSocketSubscription() {
    const currentMachineIds = new Set(this.machines.map(m => m.id));
    const previousIds = this.previousMachineIds;

    const toUnsubscribe = Array.from(previousIds).filter(id => !currentMachineIds.has(id));
    const toSubscribe = Array.from(currentMachineIds).filter(id => !previousIds.has(id));

    if (toUnsubscribe.length > 0) {
      console.log('[MachineList] Unsubscribing from machines:', toUnsubscribe);
      this.webSocketService.unsubscribeFromMachines(toUnsubscribe);
    }

    if (toSubscribe.length > 0) {
      console.log('[MachineList] Subscribing to machines:', toSubscribe);
      this.webSocketService.subscribeToMachines(toSubscribe);
    }

    this.previousMachineIds = new Set(currentMachineIds);
  }

  loadUsers() {
    this.userService.getAll().subscribe({
      next: (users) => {
        this.users = users;
        this.usersMap = {};
        users.forEach(user => {
          this.usersMap[user.id] = user;
        });
      },
      error: (error) => {
        console.error('Greška pri učitavanju korisnika:', error);
      }
    });
  }

  getUserById(userId: number): User | undefined {
    return this.usersMap[userId];
  }

  loadMachines() {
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

    if (this.searchName) {
      searchRequest.name = this.searchName;
    }
    if (this.selectedStatuses.length > 0) {
      searchRequest.status = this.selectedStatuses[0];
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
      error: (error) => {
        console.error('Greška pri učitavanju mašina:', error);
        this.error = 'Greška pri učitavanju mašina.';
        this.loading = false;
        if (error.error && error.error.message) {
          this.error = error.error.message;
        }
      }
    });
  }

  hasAllPermissions(): boolean {
    return this.auth.hasPermission('admin_all_machines') || false;
  }

  applyFilters() {
    if (this.selectedStatuses.length === 2) {
      alert('Ne možete izabrati oba statusa istovremeno. Molimo izaberite samo jedan status ili nijedan.');
      return;
    }
    
    this.currentPage = 0;
    this.loadMachines();
  }

  clearFilters() {
    this.searchName = '';
    this.selectedStatuses = [];
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 0;
    this.loadMachines();
  }

  goToPage(page: number) {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadMachines();
    }
  }

  previousPage() {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadMachines();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadMachines();
    }
  }

  changePageSize(newSize: number) {
    this.pageSize = newSize;
    this.currentPage = 0;
    this.loadMachines();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(0, this.currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(this.totalPages - 1, startPage + maxPagesToShow - 1);
    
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

  toggleStatus(status: MachineStatus) {
    const index = this.selectedStatuses.indexOf(status);
    if (index === -1) {
      this.selectedStatuses.push(status);
    } else {
      this.selectedStatuses.splice(index, 1);
    }
  }

  isStatusSelected(status: MachineStatus): boolean {
    return this.selectedStatuses.includes(status);
  }

  startMachine(id: number) {
    this.operationInProgress[id] = true;
    this.machineService.start(id).subscribe({
      next: () => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      },
      error: (error) => {
        this.operationInProgress[id] = false;
        console.error('Greška pri pokretanju mašine:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri pokretanju mašine. Pokušajte ponovo.');
        }
      }
    });
  }

  stopMachine(id: number) {
    this.operationInProgress[id] = true;
    this.machineService.stop(id).subscribe({
      next: () => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      },
      error: (error) => {
        this.operationInProgress[id] = false;
        console.error('Greška pri zaustavljanju mašine:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri zaustavljanju mašine. Pokušajte ponovo.');
        }
      }
    });
  }

  restartMachine(id: number) {
    this.operationInProgress[id] = true;
    this.machineService.restart(id).subscribe({
      next: () => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      },
      error: (error) => {
        this.operationInProgress[id] = false;
        console.error('Greška pri restartovanju mašine:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri restartovanju mašine. Pokušajte ponovo.');
        }
      }
    });
  }

  destroyMachine(id: number) {
    if (!confirm('Da li ste sigurni da želite da uništite ovu mašinu?')) {
      return;
    }

    this.operationInProgress[id] = true;
    this.machineService.destroy(id).subscribe({
      next: () => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      },
      error: (error) => {
        this.operationInProgress[id] = false;
        console.error('Greška pri uništavanju mašine:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else if (error.status === 400) {
          alert('Mašina mora biti ugašena da bi bila uništena');
        } else {
          alert('Greška pri uništavanju mašine. Pokušajte ponovo.');
        }
      }
    });
  }

  scheduleMachine(machine: Machine) {
    this.selectedMachine = machine;
    this.showScheduleForm = true;
    this.scheduleDate = '';
    this.scheduleTime = '';
    this.scheduleOperation = 'START';
  }

  closeScheduleForm() {
    this.showScheduleForm = false;
    this.selectedMachine = undefined;
  }

  confirmSchedule() {
    if (!this.scheduleDate || !this.scheduleTime || !this.selectedMachine) {
      alert('Unesite datum i vreme');
      return;
    }

    const scheduledDateTime = new Date(`${this.scheduleDate}T${this.scheduleTime}`);
    const now = new Date();

    if (scheduledDateTime <= now) {
      alert('Datum i vreme moraju biti u budućnosti');
      return;
    }

    this.operationInProgress[this.selectedMachine.id] = true;
    
    let operation$;
    switch (this.scheduleOperation) {
      case 'START':
        operation$ = this.machineService.start(this.selectedMachine.id, scheduledDateTime);
        break;
      case 'STOP':
        operation$ = this.machineService.stop(this.selectedMachine.id, scheduledDateTime);
        break;
      case 'RESTART':
        operation$ = this.machineService.restart(this.selectedMachine.id, scheduledDateTime);
        break;
      default:
        this.operationInProgress[this.selectedMachine.id] = false;
        return;
    }

    operation$.subscribe({
      next: () => {
        this.operationInProgress[this.selectedMachine!.id] = false;
        alert(`Operacija ${this.scheduleOperation} je zakazana za mašinu ${this.selectedMachine?.name} na ${scheduledDateTime.toLocaleString('sr-RS')}`);
        this.closeScheduleForm();
        this.loadMachines();
      },
      error: (error) => {
        this.operationInProgress[this.selectedMachine!.id] = false;
        console.error('Greška pri zakazivanju operacije:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri zakazivanju operacije. Pokušajte ponovo.');
        }
      }
    });
  }
}

