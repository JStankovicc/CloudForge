import { Pipe, PipeTransform } from '@angular/core';
import { User } from '../models';

@Pipe({
  name: 'userFullName'
})
export class UserFullNamePipe implements PipeTransform {
  transform(user: User | undefined | null): string {
    if (!user) return 'N/A';
    return `${user.firstName} ${user.lastName}`;
  }
}

