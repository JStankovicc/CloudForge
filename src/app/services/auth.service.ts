import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../models';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUser?: User;

  constructor(private router: Router, private userService: UserService) {
    const saved = localStorage.getItem('user');
    if (saved) this.currentUser = JSON.parse(saved);
  }

  login(email: string, password: string): boolean {
    const user = this.userService.getAll().find(u => u.email === email && u.password === password);
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
      this.currentUser = user;
      return true;
    }
    return false;
  }

  logout() {
    localStorage.removeItem('user');
    this.currentUser = undefined;
    this.router.navigate(['/login']);
  }

  getUser() {
    return this.currentUser;
  }

  hasPermission(perm: string) {
    return this.currentUser?.permissions.includes(perm);
  }

  isLoggedIn() {
    return !!this.currentUser;
  }
}
