import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { Machine, MachineStatus } from '../../models';

@Component({
  selector: 'app-create-machine',
  templateUrl: './create-machine.component.html',
  styleUrls: []
})
export class CreateMachineComponent {
  name = '';

  constructor(
    public auth: AuthService,
    private machineService: MachineService,
    private router: Router
  ) {}

  createMachine() {
    if (!this.auth.hasPermission('create_machine')) return;
    if (!this.name.trim()) {
      alert('Unesite naziv mašine');
      return;
    }

    const user = this.auth.getUser();
    if (!user) return;

    const newMachine: Machine = {
      id: 0,
      name: this.name,
      status: MachineStatus.STOPPED,
      createdBy: user.id,
      active: true,
      createdAt: new Date()
    };

    this.machineService.add(newMachine);
    this.router.navigate(['/machines']);
  }
}

