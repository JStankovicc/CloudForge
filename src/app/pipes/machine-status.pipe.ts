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
      case MachineStatus.STARTING:
        return 'Paljenje...';
      case MachineStatus.STOPPING:
        return 'Gašenje...';
      case MachineStatus.RESTARTING:
        return 'Restartovanje...';
      default:
        return status;
    }
  }
}

