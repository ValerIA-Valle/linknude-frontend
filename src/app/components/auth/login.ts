import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { finalize } from 'rxjs';
import { showAuthError } from './auth-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './auth.css'
})
export class LoginComponent {
  readonly loginForm = inject(FormBuilder).nonNullable.group({
    identifier: ['', Validators.required],
    password: ['', Validators.required]
  });
  loading = false;

  constructor(private authService: AuthService, private router: Router) {}

  submit(): void {
    if (this.loginForm.invalid || this.loading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService.login(this.loginForm.getRawValue()).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: () => {
        this.loading = false;
        void this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        console.error('Error al iniciar sesión:', error);
        this.loading = false;
        showAuthError(error, this.router, true);
      }
    });
  }

  showError(controlName: 'identifier' | 'password'): boolean {
    const control = this.loginForm.controls[controlName];
    return control.touched && control.hasError('required');
  }
}
