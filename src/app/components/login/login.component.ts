import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit() {
    if (this.auth.login(this.email, this.password)) {
      const user = this.auth.getUser();
      if (!user?.permissions.length) {
        this.router.navigate(['/without-permissions']);
      } else {
        this.router.navigate([this.getFirstAvailableRoute()]);
      }
    } else {
      this.error = 'Neispravni podaci!';
    }
  }

  getFirstAvailableRoute(): string {
    if (this.auth.hasPermission('read_users')) {
      return '/users';
    }
    if (this.auth.hasPermission('search_machines')) {
      return '/machines';
    }
    if (this.auth.hasPermission('create_users')) {
      return '/create-user';
    }
    if (this.auth.hasPermission('create_machine')) {
      return '/create-machine';
    }
    return '/without-permissions';
  }
}
