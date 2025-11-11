import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { Machine, MachineStatus } from '../../models';

@Component({
  selector: 'app-machine-list',
  templateUrl: './machine-list.component.html',
  styleUrls: ['./machine-list.component.css']
})
export class MachineListComponent implements OnInit {
  machines: Machine[] = [];
  filteredMachines: Machine[] = [];
  
  searchName = '';
  selectedStatuses: MachineStatus[] = [];
  dateFrom = '';
  dateTo = '';
  
  MachineStatus = MachineStatus;
  availableStatuses = Object.values(MachineStatus);
  
  operationInProgress: { [key: number]: boolean } = {};
  
  showScheduleForm = false;
  selectedMachine?: Machine;
  scheduleDate = '';
  scheduleTime = '';
  scheduleOperation: 'START' | 'STOP' | 'RESTART' = 'START';

  constructor(
    public auth: AuthService,
    private machineService: MachineService
  ) {}

  ngOnInit() {
    this.loadMachines();
  }

  loadMachines() {
    const user = this.auth.getUser();
    if (!user) return;

    if (this.hasAllPermissions()) {
      this.machines = this.machineService.getAll();
    } else {
      this.machines = this.machineService.getByUserId(user.id);
    }
    this.filteredMachines = [...this.machines];
  }

  hasAllPermissions(): boolean {
    return this.auth.hasPermission('admin_all_machines') || false;
  }

  applyFilters() {
    const filters: any = {};
    
    if (this.searchName) {
      filters.name = this.searchName;
    }
    
    if (this.selectedStatuses.length > 0) {
      filters.statuses = this.selectedStatuses;
    }
    
    if (this.dateFrom) {
      filters.dateFrom = new Date(this.dateFrom);
    }
    
    if (this.dateTo) {
      filters.dateTo = new Date(this.dateTo);
    }

    const user = this.auth.getUser();
    if (!user) return;

    let allMachines: Machine[];
    if (this.hasAllPermissions()) {
      allMachines = this.machineService.getAll();
    } else {
      allMachines = this.machineService.getByUserId(user.id);
    }

    this.filteredMachines = allMachines.filter(machine => {
      if (filters.name && !machine.name.toLowerCase().includes(filters.name.toLowerCase())) {
        return false;
      }
      if (filters.statuses && !filters.statuses.includes(machine.status)) {
        return false;
      }
      if (filters.dateFrom && machine.createdAt < filters.dateFrom) {
        return false;
      }
      if (filters.dateTo && machine.createdAt > filters.dateTo) {
        return false;
      }
      return true;
    });
  }

  clearFilters() {
    this.searchName = '';
    this.selectedStatuses = [];
    this.dateFrom = '';
    this.dateTo = '';
    this.loadMachines();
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
    this.machineService.start(id)
      .then(() => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      })
      .catch(err => {
        this.operationInProgress[id] = false;
        alert('Greška: ' + err);
      });
  }

  stopMachine(id: number) {
    this.operationInProgress[id] = true;
    this.machineService.stop(id)
      .then(() => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      })
      .catch(err => {
        this.operationInProgress[id] = false;
        alert('Greška: ' + err);
      });
  }

  restartMachine(id: number) {
    this.operationInProgress[id] = true;
    this.machineService.restart(id)
      .then(() => {
        this.operationInProgress[id] = false;
        this.loadMachines();
      })
      .catch(err => {
        this.operationInProgress[id] = false;
        alert('Greška: ' + err);
      });
  }

  destroyMachine(id: number) {
    if (!confirm('Da li ste sigurni da želite da uništite ovu mašinu?')) {
      return;
    }

    if (this.machineService.destroy(id)) {
      this.loadMachines();
    } else {
      alert('Mašina mora biti ugašena da bi bila uništena');
    }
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
    if (!this.scheduleDate || !this.scheduleTime) {
      alert('Unesite datum i vreme');
      return;
    }

    const scheduledDateTime = new Date(`${this.scheduleDate}T${this.scheduleTime}`);
    const now = new Date();

    if (scheduledDateTime <= now) {
      alert('Datum i vreme moraju biti u budućnosti');
      return;
    }

    alert(`Operacija ${this.scheduleOperation} je zakazana za mašinu ${this.selectedMachine?.name} na ${scheduledDateTime.toLocaleString('sr-RS')}`);
    this.closeScheduleForm();
  }
}

