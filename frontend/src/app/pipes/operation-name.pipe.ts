import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'operationName'
})
export class OperationNamePipe implements PipeTransform {
  transform(operation: string): string {
    const operationMap: { [key: string]: string } = {
      'START': 'Start',
      'STOP': 'Stop',
      'RESTART': 'Restart',
      'STARTING': 'Starting...',
      'STOPPING': 'Stopping...',
      'RESTARTING': 'Restarting...'
    };
    return operationMap[operation] || operation;
  }
}
