import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'operationName'
})
export class OperationNamePipe implements PipeTransform {
  transform(operation: string): string {
    const operationMap: { [key: string]: string } = {
      'START': 'Pokretanje',
      'STOP': 'Zaustavljanje',
      'RESTART': 'Restartovanje',
      'STARTING': 'Paljenje...',
      'STOPPING': 'Gašenje...',
      'RESTARTING': 'Restartovanje...'
    };
    return operationMap[operation] || operation;
  }
}

