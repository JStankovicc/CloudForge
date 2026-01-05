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
  loading = false;

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit() {
    if (!this.email || !this.password) {
      this.error = 'Molimo unesite email i lozinku!';
      return;
    }

    this.loading = true;
    this.error = '';

    this.auth.login(this.email, this.password).subscribe({
      next: (success) => {
        this.loading = false;
        if (success) {
          const user = this.auth.getUser();
          if (!user?.permissions.length) {
            this.router.navigate(['/without-permissions']);
          } else {
            this.router.navigate([this.getFirstAvailableRoute()]);
          }
        } else {
          this.error = 'Neispravni podaci!';
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Greška pri prijavljivanju. Pokušajte ponovo.';
      }
    });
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
