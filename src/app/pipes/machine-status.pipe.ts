import { Pipe, PipeTransform } from '@angular/core';
import { MachineStatus } from '../models';

@Pipe({
  name: 'machineStatus'
})
export class MachineStatusPipe implements PipeTransform {
  transform(status: MachineStatus): string {
    switch (status) {
      case MachineStatus.RUNNING:
        return 'Upaljena';
      case MachineStatus.STOPPED:
        return 'Ugašena';
      default:
        return status;
    }
  }
}

