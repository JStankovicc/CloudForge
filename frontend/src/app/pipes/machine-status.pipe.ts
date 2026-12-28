import { Pipe, PipeTransform } from '@angular/core';
import { MachineStatus } from '../models';

@Pipe({
  name: 'machineStatus'
})
export class MachineStatusPipe implements PipeTransform {
  transform(status: MachineStatus): string {
    switch (status) {
      case MachineStatus.RUNNING:
        return 'Running';
      case MachineStatus.STOPPED:
        return 'Stopped';
      case MachineStatus.STARTING:
        return 'Starting...';
      case MachineStatus.STOPPING:
        return 'Stopping...';
      case MachineStatus.RESTARTING:
        return 'Restarting...';
      default:
        return status;
    }
  }
}
