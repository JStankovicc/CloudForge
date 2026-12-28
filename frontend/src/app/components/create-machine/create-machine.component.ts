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

    const createRequest = {
      name: this.name.trim()
    };

    this.machineService.create(createRequest).subscribe({
      next: () => {
        this.router.navigate(['/machines']);
      },
      error: (error) => {
        console.error('Greška pri kreiranju mašine:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri kreiranju mašine. Pokušajte ponovo.');
        }
      }
    });
  }
}

