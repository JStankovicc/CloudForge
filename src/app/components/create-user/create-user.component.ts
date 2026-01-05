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

    if (!this.firstName || !this.lastName || !this.email || !this.password || this.permissions.length === 0) {
      alert('Sva polja su obavezna i morate izabrati bar jednu dozvolu.');
      return;
    }

    const registerRequest = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      permissions: this.permissions
    };

    this.auth.register(registerRequest).subscribe({
      next: (response) => {
        // Uspešno kreiran korisnik
        this.router.navigate(['/users']);
      },
      error: (error) => {
        console.error('Greška pri kreiranju korisnika:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri kreiranju korisnika. Pokušajte ponovo.');
        }
      }
    });
  }
}
