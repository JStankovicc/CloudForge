import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { UserListComponent } from './components/user-list/user-list.component';
import { CreateUserComponent } from './components/create-user/create-user.component';
import { EditUserComponent } from './components/edit-user/edit-user.component';
import { MachineListComponent } from './components/machine-list/machine-list.component';
import { CreateMachineComponent } from './components/create-machine/create-machine.component';
import { ErrorMessagesComponent } from './components/error-messages/error-messages.component';
import { WithoutPermissionsComponent } from './components/without-permissions/without-permissions.component';
import { ForbiddenComponent } from './components/forbidden/forbidden.component';
import { AuthGuard } from './services/auth.guard';
import { PermissionGuard } from './services/permission.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { 
    path: 'users/edit/:id', 
    component: EditUserComponent, 
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: 'update_users' }
  },
  { 
    path: 'users', 
    component: UserListComponent, 
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: 'read_users' }
  },
  { 
    path: 'create-user', 
    component: CreateUserComponent, 
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: 'create_users' }
  },
  { 
    path: 'machines', 
    component: MachineListComponent, 
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: 'search_machines' }
  },
  { 
    path: 'create-machine', 
    component: CreateMachineComponent, 
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: 'create_machine' }
  },
  { 
    path: 'errors', 
    component: ErrorMessagesComponent, 
    canActivate: [AuthGuard]
  },
  { path: 'without-permissions', component: WithoutPermissionsComponent },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
