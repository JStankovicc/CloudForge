import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(private auth: AuthService, private router: Router) {}

  fillDemo(email: string, password: string): void {
    this.email = email;
    this.password = password;
    this.error = '';
  }

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password.';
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
            this.router.navigate([this.auth.getFirstAvailableRoute()]);
          }
        } else {
          this.error = 'Invalid credentials.';
        }
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 401 || err.status === 403) {
          this.error = err.error?.message || 'Invalid email or password.';
        } else if (err.status === 0) {
          this.error = 'Cannot connect to server. Please ensure the backend is running.';
        } else {
          this.error = err.error?.message || 'Sign in failed. Please try again.';
        }
      }
    });
  }
}
