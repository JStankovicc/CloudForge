export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  permissions: string[];
  token?: string;
}

export enum Permission {
  READ_USERS = 'read_users',
  CREATE_USERS = 'create_users',
  UPDATE_USERS = 'update_users',
  DELETE_USERS = 'delete_users',
  SEARCH_MACHINES = 'search_machines',
  START_MACHINE = 'start_machine',
  STOP_MACHINE = 'stop_machine',
  RESTART_MACHINE = 'restart_machine',
  CREATE_MACHINE = 'create_machine',
  DESTROY_MACHINE = 'destroy_machine',
  ADMIN_ALL_MACHINES = 'admin_all_machines'
}

export enum MachineStatus {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
  STARTING = 'STARTING',
  STOPPING = 'STOPPING',
  RESTARTING = 'RESTARTING'
}

export interface Machine {
  id: number;
  name: string;
  status: MachineStatus;
  createdBy: number;
  active: boolean;
  createdAt: Date;
}

export interface ErrorMessage {
  id: number;
  date: Date;
  machineId: number;
  operation: string;
  message: string;
}

export interface ScheduledOperation {
  id: number;
  machineId: number;
  operation: 'START' | 'STOP' | 'RESTART';
  scheduledFor: Date;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
}
