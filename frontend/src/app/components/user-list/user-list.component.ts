import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html'
})
export class UserListComponent implements OnInit {
  users: User[] = [];
  loading = false;
  error: string | null = null;

  constructor(public auth: AuthService, private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  isCurrentUser(userId: number): boolean {
    return this.auth.getUser()?.id === userId;
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;

    this.userService.getAll().subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load users.';
        this.loading = false;
      }
    });
  }

  deleteUser(id: number): void {
    if (!this.auth.hasPermission('delete_users')) return;
    if (this.isCurrentUser(id)) {
      this.error = 'You cannot delete your own account.';
      return;
    }

    if (!confirm('Are you sure you want to delete this user?')) {
      return;
    }

    this.loading = true;
    this.error = null;

    this.userService.delete(id).subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (err) => {
        this.loading = false;
        if (err.error?.message) {
          this.error = err.error.message;
        } else if (err.status === 403) {
          this.error = 'You do not have permission to delete users.';
        } else if (err.status === 404) {
          this.error = 'User not found.';
        } else {
          this.error = 'Failed to delete user. Please try again.';
        }
      }
    });
  }
}
