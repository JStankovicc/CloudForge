import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MachineService } from '../../services/machine.service';
import { ErrorMessage } from '../../models';

@Component({
  selector: 'app-error-messages',
  templateUrl: './error-messages.component.html',
  styleUrls: ['./error-messages.component.css']
})
export class ErrorMessagesComponent implements OnInit {
  errorMessages: ErrorMessage[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    public auth: AuthService,
    private machineService: MachineService
  ) {}

  ngOnInit(): void {
    this.loadErrors();
  }

  loadErrors(): void {
    this.loading = true;
    this.error = null;

    this.machineService.getAllErrorMessages().subscribe({
      next: (errors) => {
        this.errorMessages = errors;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load error logs.';
        this.loading = false;
      }
    });
  }
}
