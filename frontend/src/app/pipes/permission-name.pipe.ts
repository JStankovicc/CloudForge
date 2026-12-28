import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'permissionName'
})
export class PermissionNamePipe implements PipeTransform {
  transform(permission: string): string {
    const permissionMap: { [key: string]: string } = {
      'read_users': 'Read Users',
      'create_users': 'Create Users',
      'update_users': 'Update Users',
      'delete_users': 'Delete Users',
      'search_machines': 'Search Machines',
      'start_machine': 'Start Machine',
      'stop_machine': 'Stop Machine',
      'restart_machine': 'Restart Machine',
      'create_machine': 'Create Machine',
      'destroy_machine': 'Destroy Machine',
      'admin_all_machines': 'Admin All Machines'
    };
    return permissionMap[permission] || permission;
  }
}
