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
      this.loadUser();
    }
  }

  loadUser() {
    this.userService.getById(this.userId).subscribe({
      next: (user) => {
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.email = user.email;
        this.password = ''; // Password se ne vraća iz backend-a
        this.permissions = [...user.permissions];
      },
      error: (error) => {
        console.error('Greška pri učitavanju korisnika:', error);
        alert('Greška pri učitavanju korisnika. Pokušajte ponovo.');
        this.router.navigate(['/users']);
      }
    });
  }

  updateUser() {
    if (!this.auth.hasPermission('update_users')) return;

    if (!this.firstName || !this.lastName || !this.email || this.permissions.length === 0) {
      alert('Sva polja su obavezna i morate izabrati bar jednu dozvolu.');
      return;
    }

    const updateRequest = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      permissions: this.permissions
    };

    // Ako je password unet, dodajemo ga u request
    if (this.password && this.password.trim() !== '') {
      (updateRequest as any).password = this.password;
    }

    this.userService.update(this.userId, updateRequest).subscribe({
      next: () => {
        this.router.navigate(['/users']);
      },
      error: (error) => {
        console.error('Greška pri ažuriranju korisnika:', error);
        if (error.error && error.error.message) {
          alert('Greška: ' + error.error.message);
        } else {
          alert('Greška pri ažuriranju korisnika. Pokušajte ponovo.');
        }
      }
    });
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

