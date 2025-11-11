import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models';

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

  constructor(public auth: AuthService, private userService: UserService, private router: Router) {}

  togglePermission(perm: string) {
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

  createUser() {
    if (!this.auth.hasPermission('create_users')) return;

    const newUser: User = {
      id: 0,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      permissions: this.permissions
    };

    this.userService.add(newUser);
    this.router.navigate(['/users']);
  }
}
