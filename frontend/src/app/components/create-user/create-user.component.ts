import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-create-user',
  templateUrl: './create-user.component.html',
  styleUrls: []
})
export class CreateUserComponent {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  permissions: string[] = [];
  error: string | null = null;
  submitting = false;

  allPermissions = [
    'read_users',
    'create_users',
    'update_users',
    'delete_users',
    'search_machines',
    'start_machine',
    'stop_machine',
    'restart_machine',
    'create_machine',
    'destroy_machine',
    'admin_all_machines'
  ];

  constructor(public auth: AuthService, private router: Router) {}

  togglePermission(perm: string): void {
    const index = this.permissions.indexOf(perm);
    if (index === -1) {
      this.permissions.push(perm);
    } else {
      this.permissions.splice(index, 1);
    }
  }

  hasPermissionSelected(perm: string): boolean {
    return this.permissions.includes(perm);
  }

  createUser(): void {
    if (!this.auth.hasPermission('create_users')) return;

    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || !this.password.trim() || this.permissions.length === 0) {
      this.error = 'All fields are required and at least one permission must be selected.';
      return;
    }

    this.error = null;
    this.submitting = true;

    this.auth.register({
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      password: this.password,
      permissions: this.permissions
    }).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.submitting = false;
        this.error = err.error?.message || 'Failed to create user. Please try again.';
      }
    });
  }
}
