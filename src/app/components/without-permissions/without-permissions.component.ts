import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-without-permissions',
  templateUrl: './without-permissions.component.html',
  styleUrls: ['./without-permissions.component.css']
})
export class WithoutPermissionsComponent {
  constructor(private auth: AuthService) {}

  logout() {
    this.auth.logout();
  }
}
