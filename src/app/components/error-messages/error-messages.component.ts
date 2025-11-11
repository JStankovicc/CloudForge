import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { ErrorMessage } from '../../models';

@Component({
  selector: 'app-error-messages',
  templateUrl: './error-messages.component.html',
  styleUrls: ['./error-messages.component.css']
})
export class ErrorMessagesComponent implements OnInit {
  errorMessages: ErrorMessage[] = [];

  constructor(
    public auth: AuthService,
    private machineService: MachineService
  ) {}

  ngOnInit() {
    this.loadErrors();
  }

  loadErrors() {
    const user = this.auth.getUser();
    if (!user) return;

    if (this.hasAllPermissions()) {
      this.errorMessages = this.machineService.getAllErrors();
    } else {
      const userMachineIds = this.machineService.getByUserId(user.id).map(m => m.id);
      this.errorMessages = this.machineService.getErrorsByMachineIds(userMachineIds);
    }
  }

  hasAllPermissions(): boolean {
    return this.auth.hasPermission('admin_all_machines') || false;
  }

  getMachineName(machineId: number): string {
    const machine = this.machineService.getById(machineId);
    return machine ? machine.name : `Mašina #${machineId}`;
  }
}

