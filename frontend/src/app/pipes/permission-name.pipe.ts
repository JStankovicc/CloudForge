import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'permissionName'
})
export class PermissionNamePipe implements PipeTransform {
  transform(permission: string): string {
    const permissionMap: { [key: string]: string } = {
      'read_users': 'Čitanje korisnika',
      'create_users': 'Kreiranje korisnika',
      'update_users': 'Ažuriranje korisnika',
      'delete_users': 'Brisanje korisnika',
      'search_machines': 'Pretraga mašina',
      'start_machine': 'Pokretanje mašine',
      'stop_machine': 'Zaustavljanje mašine',
      'restart_machine': 'Restartovanje mašine',
      'create_machine': 'Kreiranje mašine',
      'destroy_machine': 'Uništavanje mašine',
      'admin_all_machines': 'Admin svih mašina'
    };
    return permissionMap[permission] || permission;
  }
}

