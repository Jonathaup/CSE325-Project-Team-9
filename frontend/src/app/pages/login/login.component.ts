import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-7 col-lg-5">
          <div class="card border-0 shadow-sm rounded-4 p-4">
            <div class="card-body">
              <div class="text-center mb-4">
                <i class="bi bi-person-lock fs-1 text-warning"></i>
                <h2 class="fw-bold mt-2">Welcome Back</h2>
                <p class="text-muted small">Sign in to access your personal cookbook and grocery list.</p>
              </div>

              @if (errorMessage()) {
                <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
                  <i class="bi bi-exclamation-circle-fill me-2"></i>
                  <span>{{ errorMessage() }}</span>
                </div>
              }

              <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
                <div class="mb-3">
                  <label for="email" class="form-label fw-semibold">Email Address</label>
                  <input
                    id="email"
                    type="email"
                    class="form-control form-control-lg"
                    formControlName="email"
                    placeholder="chef@example.com"
                    [class.is-invalid]="isInvalid('email')"
                  />
                  @if (isInvalid('email')) {
                    <div class="invalid-feedback">Please enter a valid email address.</div>
                  }
                </div>

                <div class="mb-4">
                  <label for="password" class="form-label fw-semibold">Password</label>
                  <input
                    id="password"
                    type="password"
                    class="form-control form-control-lg"
                    formControlName="password"
                    placeholder="••••••••"
                    [class.is-invalid]="isInvalid('password')"
                  />
                  @if (isInvalid('password')) {
                    <div class="invalid-feedback">Password is required.</div>
                  }
                </div>

                <button
                  type="submit"
                  class="btn btn-dark btn-lg w-100 mb-3"
                  [disabled]="submitting()"
                >
                  @if (submitting()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>Signing in...
                  } @else {
                    Sign In
                  }
                </button>
              </form>

              <p class="text-center text-muted small mb-0">
                New to Recipe Manager?
                <a routerLink="/register" class="fw-semibold text-decoration-none">Create an account</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  isInvalid(field: 'email' | 'password'): boolean {
    const ctrl = this.form.controls[field];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/recipes']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid email or password.');
      }
    });
  }
}
