import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-edit-user',
  templateUrl: './edit-user.component.html',
  styleUrls: ['./edit-user.component.css']
})
export class EditUserComponent implements OnInit {
  userId!: number;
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

  constructor(
    public auth: AuthService,
    private userService: UserService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.userId = +id;
      this.loadUser();
    }
  }

  loadUser(): void {
    this.userService.getById(this.userId).subscribe({
      next: (user) => {
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.email = user.email;
        this.password = '';
        this.permissions = [...user.permissions];
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load user details.';
      }
    });
  }

  updateUser(): void {
    if (!this.auth.hasPermission('update_users')) return;

    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || this.permissions.length === 0) {
      this.error = 'All required fields must be filled and at least one permission must be selected.';
      return;
    }

    const updateRequest: any = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      permissions: this.permissions
    };

    if (this.password && this.password.trim() !== '') {
      updateRequest.password = this.password;
    }

    this.error = null;
    this.submitting = true;

    this.userService.update(this.userId, updateRequest).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.submitting = false;
        this.error = err.error?.message || 'Failed to update user. Please try again.';
      }
    });
  }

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
}
