import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models';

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

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.userId = +id;
      const user = this.userService.getById(this.userId);
      if (user) {
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.email = user.email;
        this.password = user.password;
        this.permissions = [...user.permissions];
      }
    }
  }

  updateUser() {
    if (!this.auth.hasPermission('update_users')) return;

    const updatedUser: User = {
      id: this.userId,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      permissions: this.permissions
    };

    this.userService.update(this.userId, updatedUser);
    this.router.navigate(['/users']);
  }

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
}

