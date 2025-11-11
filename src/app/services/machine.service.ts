import { Injectable } from '@angular/core';
import { Machine, MachineStatus, ErrorMessage } from '../models';

@Injectable({ providedIn: 'root' })
export class MachineService {
  private machines: Machine[] = [
    {
      id: 1,
      name: 'Mašina 01',
      status: MachineStatus.RUNNING,
      createdBy: 1,
      active: true,
      createdAt: new Date('2023-07-15')
    },
    {
      id: 2,
      name: 'Mašina 02',
      status: MachineStatus.RUNNING,
      createdBy: 1,
      active: true,
      createdAt: new Date('2023-11-22')
    },
    {
      id: 3,
      name: 'Mašina 03',
      status: MachineStatus.STOPPED,
      createdBy: 1,
      active: true,
      createdAt: new Date('2024-03-08')
    },
    {
      id: 4,
      name: 'Mašina 04',
      status: MachineStatus.STOPPED,
      createdBy: 2,
      active: true,
      createdAt: new Date('2024-06-30')
    },
    {
      id: 5,
      name: 'Mašina 05',
      status: MachineStatus.RUNNING,
      createdBy: 2,
      active: true,
      createdAt: new Date('2024-09-14')
    },
    {
      id: 6,
      name: 'Mašina 06',
      status: MachineStatus.STOPPED,
      createdBy: 2,
      active: true,
      createdAt: new Date('2025-11-11')
    }
  ];

  private errorMessages: ErrorMessage[] = [
    {
      id: 1,
      date: new Date('2025-11-10T14:30:00'),
      machineId: 1,
      operation: 'START',
      message: 'Mašina je već upaljena'
    },
    {
      id: 2,
      date: new Date('2025-11-10T15:45:00'),
      machineId: 2,
      operation: 'STOP',
      message: 'Mašina je već ugašena'
    },
    {
      id: 3,
      date: new Date('2025-11-11T09:15:00'),
      machineId: 4,
      operation: 'RESTART',
      message: 'Mašina mora biti upaljena da bi bila restartovana'
    },
    {
      id: 4,
      date: new Date('2025-11-11T11:20:00'),
      machineId: 5,
      operation: 'STOP',
      message: 'Mašina je već ugašena'
    }
  ];

  getAll(): Machine[] {
    return this.machines.filter(m => m.active);
  }

  getById(id: number): Machine | undefined {
    return this.machines.find(m => m.id === id && m.active);
  }

  getByUserId(userId: number): Machine[] {
    return this.machines.filter(m => m.active && m.createdBy === userId);
  }

  search(filters: {
    name?: string;
    statuses?: MachineStatus[];
    dateFrom?: Date;
    dateTo?: Date;
  }): Machine[] {
    let result = this.machines.filter(m => m.active);

    if (filters.name) {
      result = result.filter(m => 
        m.name.toLowerCase().includes(filters.name!.toLowerCase())
      );
    }

    if (filters.statuses && filters.statuses.length > 0) {
      result = result.filter(m => filters.statuses!.includes(m.status));
    }

    if (filters.dateFrom) {
      result = result.filter(m => m.createdAt >= filters.dateFrom!);
    }

    if (filters.dateTo) {
      result = result.filter(m => m.createdAt <= filters.dateTo!);
    }

    return result;
  }

  add(machine: Machine): Machine {
    machine.id = this.machines.length + 1;
    machine.active = true;
    machine.createdAt = new Date();
    this.machines.push(machine);
    return machine;
  }

  start(id: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const machine = this.machines.find(m => m.id === id);
      if (!machine) {
        reject('Mašina nije pronađena');
        return;
      }
      if (machine.status !== MachineStatus.STOPPED) {
        reject('Mašina mora biti ugašena da bi bila upaljena');
        return;
      }

      setTimeout(() => {
        machine.status = MachineStatus.RUNNING;
        resolve();
      }, 10000 + Math.random() * 5000);
    });
  }

  stop(id: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const machine = this.machines.find(m => m.id === id);
      if (!machine) {
        reject('Mašina nije pronađena');
        return;
      }
      if (machine.status !== MachineStatus.RUNNING) {
        reject('Mašina mora biti upaljena da bi bila ugašena');
        return;
      }

      setTimeout(() => {
        machine.status = MachineStatus.STOPPED;
        resolve();
      }, 10000 + Math.random() * 5000);
    });
  }

  restart(id: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const machine = this.machines.find(m => m.id === id);
      if (!machine) {
        reject('Mašina nije pronađena');
        return;
      }
      if (machine.status !== MachineStatus.RUNNING) {
        reject('Mašina mora biti upaljena da bi bila restartovana');
        return;
      }

      const totalTime = 10000 + Math.random() * 5000;
      const halfTime = totalTime / 2;

      setTimeout(() => {
        machine.status = MachineStatus.STOPPED;
        setTimeout(() => {
          machine.status = MachineStatus.RUNNING;
          resolve();
        }, halfTime);
      }, halfTime);
    });
  }

  destroy(id: number): boolean {
    const machine = this.machines.find(m => m.id === id);
    if (!machine) {
      return false;
    }
    if (machine.status !== MachineStatus.STOPPED) {
      return false;
    }
    machine.active = false;
    return true;
  }

  getAllErrors(): ErrorMessage[] {
    return this.errorMessages;
  }

  getErrorsByMachineIds(machineIds: number[]): ErrorMessage[] {
    return this.errorMessages.filter(error => machineIds.includes(error.machineId));
  }
}

