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

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.loading = true;
    this.error = null;
    
    this.userService.getAll().subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
      },
      error: (error) => {
        console.error('Greška pri učitavanju korisnika:', error);
        this.error = 'Greška pri učitavanju korisnika.';
        this.loading = false;
        if (error.error && error.error.message) {
          this.error = error.error.message;
        }
      }
    });
  }

  deleteUser(id: number) {
    if (!this.auth.hasPermission('delete_users')) return;
    
    if (confirm('Da li ste sigurni da želite da obrišete ovog korisnika?')) {
      this.loading = true;
      this.error = null;
      
      this.userService.delete(id).subscribe({
        next: () => {
          // Uspešno obrisan korisnik, ponovo učitaj listu
          this.loadUsers();
        },
        error: (error) => {
          console.error('Greška pri brisanju korisnika:', error);
          this.loading = false;
          
          if (error.error && error.error.message) {
            this.error = error.error.message;
            alert('Greška: ' + error.error.message);
          } else if (error.status === 403) {
            this.error = 'Nemate dozvolu za brisanje korisnika.';
            alert('Nemate dozvolu za brisanje korisnika.');
          } else if (error.status === 404) {
            this.error = 'Korisnik nije pronađen.';
            alert('Korisnik nije pronađen.');
          } else {
            this.error = 'Greška pri brisanju korisnika.';
            alert('Greška pri brisanju korisnika. Pokušajte ponovo.');
          }
        }
      });
    }
  }
}
