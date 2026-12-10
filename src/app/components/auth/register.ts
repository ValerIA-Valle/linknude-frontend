import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { finalize } from 'rxjs';
import { showAuthError } from './auth-error';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './auth.css'
})
export class RegisterComponent implements OnInit {
  readonly registerForm = inject(FormBuilder).nonNullable.group({
    displayName: ['', Validators.required],
    username: ['', [Validators.required, Validators.pattern(/^\S+$/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });
  loading = false;

  constructor(private authService: AuthService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const username = this.route.snapshot.queryParamMap.get('username')?.trim();
    if (username) {
      this.registerForm.controls.username.setValue(username);
    }
  }

  submit(): void {
    if (this.registerForm.invalid || this.loading) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService.register(this.registerForm.getRawValue()).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: () => {
        this.loading = false;
        void this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        console.error('Error al registrarse:', error);
        this.loading = false;
        showAuthError(error, this.router);
      }
    });
  }

}
