import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './services/auth.interceptor';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './components/login/login.component';
import { HeaderComponent } from './components/header/header.component';
import { WithoutPermissionsComponent } from './components/without-permissions/without-permissions.component';
import { ForbiddenComponent } from './components/forbidden/forbidden.component';
import { UserListComponent } from './components/user-list/user-list.component';
import {FormsModule} from "@angular/forms";
import { CreateUserComponent } from './components/create-user/create-user.component';
import { EditUserComponent } from './components/edit-user/edit-user.component';
import { MachineListComponent } from './components/machine-list/machine-list.component';
import { CreateMachineComponent } from './components/create-machine/create-machine.component';
import { ErrorMessagesComponent } from './components/error-messages/error-messages.component';
import { MachineStatusPipe } from './pipes/machine-status.pipe';
import { PermissionNamePipe } from './pipes/permission-name.pipe';
import { OperationNamePipe } from './pipes/operation-name.pipe';
import { UserFullNamePipe } from './pipes/user-full-name.pipe';
import { RelativeDatePipe } from './pipes/relative-date.pipe';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    HeaderComponent,
    WithoutPermissionsComponent,
    ForbiddenComponent,
    UserListComponent,
    CreateUserComponent,
    EditUserComponent,
    MachineListComponent,
    CreateMachineComponent,
    ErrorMessagesComponent,
    MachineStatusPipe,
    PermissionNamePipe,
    OperationNamePipe,
    UserFullNamePipe,
    RelativeDatePipe
  ],
  imports: [
    BrowserModule,
    FormsModule,
    HttpClientModule,
    AppRoutingModule
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
