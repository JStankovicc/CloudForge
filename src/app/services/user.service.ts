import { Injectable } from '@angular/core';
import { User, Permission } from '../models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private users: User[] = [
    {
      id: 1,
      firstName: 'Jovan',
      lastName: 'Stanković',
      email: 'jovan@raf.rs',
      password: '123',
      permissions: [
        Permission.READ_USERS, 
        Permission.CREATE_USERS, 
        Permission.UPDATE_USERS, 
        Permission.DELETE_USERS,
        Permission.SEARCH_MACHINES,
        Permission.START_MACHINE,
        Permission.STOP_MACHINE,
        Permission.RESTART_MACHINE,
        Permission.CREATE_MACHINE,
        Permission.DESTROY_MACHINE,
        Permission.ADMIN_ALL_MACHINES
      ]
    },
    {
      id: 2,
      firstName: 'Petar',
      lastName: 'Petrović',
      email: 'petar@raf.rs',
      password: '123',
      permissions: [
        Permission.SEARCH_MACHINES,
        Permission.START_MACHINE,
        Permission.STOP_MACHINE,
        Permission.RESTART_MACHINE,
        Permission.CREATE_MACHINE,
        Permission.DESTROY_MACHINE
      ]
    },
    {
      id: 3,
      firstName: 'Marko',
      lastName: 'Marković',
      email: 'marko@raf.rs',
      password: '123',
      permissions: []
    }
  ];

  getAll(): User[] {
    return this.users;
  }

  getById(id: number): User | undefined {
    return this.users.find(u => u.id === id);
  }

  add(user: User) {
    user.id = this.users.length + 1;
    this.users.push(user);
  }

  update(id: number, updatedUser: User) {
    const index = this.users.findIndex(u => u.id === id);
    if (index !== -1) {
      this.users[index] = { ...updatedUser, id };
    }
  }

  delete(id: number) {
    this.users = this.users.filter(u => u.id !== id);
  }
}
