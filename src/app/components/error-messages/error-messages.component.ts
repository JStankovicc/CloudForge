import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { ErrorMessage, Machine } from '../../models';

@Component({
  selector: 'app-error-messages',
  templateUrl: './error-messages.component.html',
  styleUrls: ['./error-messages.component.css']
})
export class ErrorMessagesComponent implements OnInit {
  errorMessages: ErrorMessage[] = [];
  machines: Machine[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    public auth: AuthService,
    private machineService: MachineService
  ) {}

  ngOnInit() {
    this.loadMachines();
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
      page: 0,
      size: 1000
    };

    if (!this.hasAllPermissions()) {
      searchRequest.createdBy = user.id;
    }

    this.machineService.getAll(0, 1000).subscribe({
      next: (pageResponse) => {
        let machines = pageResponse.content;
        if (!this.hasAllPermissions()) {
          machines = machines.filter(m => m.createdBy === user.id);
        }
        this.machines = machines;
        this.loadErrors();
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

  loadErrors() {
    if (this.machines.length === 0) {
      this.loading = false;
      this.errorMessages = [];
      return;
    }

    const errorObservables = this.machines.map(machine => 
      this.machineService.getErrorMessages(machine.id)
    );

    forkJoin(errorObservables).subscribe({
      next: (errorArrays) => {
        this.errorMessages = errorArrays.flat();
        this.loading = false;
      },
      error: (error) => {
        console.error('Greška pri učitavanju grešaka:', error);
        this.error = 'Greška pri učitavanju grešaka.';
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

  getMachineName(machineId: number): string {
    const machine = this.machines.find(m => m.id === machineId);
    return machine ? machine.name : `Mašina #${machineId}`;
  }
}

