import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';

@Component({
  selector: 'app-create-machine',
  templateUrl: './create-machine.component.html',
  styleUrls: []
})
export class CreateMachineComponent {
  name = '';
  error: string | null = null;
  submitting = false;

  constructor(
    public auth: AuthService,
    private machineService: MachineService,
    private router: Router
  ) {}

  createMachine(): void {
    if (!this.auth.hasPermission('create_machine')) return;
    if (!this.name.trim()) {
      this.error = 'Please enter a machine name.';
      return;
    }

    this.error = null;
    this.submitting = true;

    this.machineService.create({ name: this.name.trim() }).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/machines']);
      },
      error: (err) => {
        this.submitting = false;
        this.error = err.error?.message || 'Failed to create machine. Please try again.';
      }
    });
  }
}
