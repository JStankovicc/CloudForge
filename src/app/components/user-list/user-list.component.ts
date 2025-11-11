import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html'
})
export class UserListComponent {
  users: User[] = [];

  constructor(public auth: AuthService, private userService: UserService) {
    this.loadUsers();
  }

  loadUsers() {
    this.users = this.userService.getAll();
  }

  deleteUser(id: number) {
    if (!this.auth.hasPermission('delete_users')) return;
    
    if (confirm('Da li ste sigurni da želite da obrišete ovog korisnika?')) {
      this.userService.delete(id);
      this.loadUsers();
    }
  }
}
