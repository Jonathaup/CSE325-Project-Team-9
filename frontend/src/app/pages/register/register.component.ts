import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-8 col-lg-5">
          <div class="card border-0 shadow-sm rounded-4 p-4">
            <div class="card-body">
              <div class="text-center mb-4">
                <i class="bi bi-person-plus fs-1 text-warning"></i>
                <h2 class="fw-bold mt-2">Create Your Account</h2>
                <p class="text-muted small">Start building your personal cookbook in seconds.</p>
              </div>

              @if (errorMessage()) {
                <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
                  <i class="bi bi-exclamation-circle-fill me-2"></i>
                  <span>{{ errorMessage() }}</span>
                </div>
              }

              <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
                <div class="mb-3">
                  <label for="displayName" class="form-label fw-semibold">Display Name</label>
                  <input
                    id="displayName"
                    type="text"
                    class="form-control"
                    formControlName="displayName"
                    placeholder="Alex Rivera"
                    [class.is-invalid]="isInvalid('displayName')"
                  />
                  @if (isInvalid('displayName')) {
                    <div class="invalid-feedback">Display name must be at least 2 characters.</div>
                  }
                </div>

                <div class="mb-3">
                  <label for="email" class="form-label fw-semibold">Email Address</label>
                  <input
                    id="email"
                    type="email"
                    class="form-control"
                    formControlName="email"
                    placeholder="alex@example.com"
                    [class.is-invalid]="isInvalid('email')"
                  />
                  @if (isInvalid('email')) {
                    <div class="invalid-feedback">Enter a valid email address.</div>
                  }
                </div>

                <div class="mb-4">
                  <label for="password" class="form-label fw-semibold">Password</label>
                  <input
                    id="password"
                    type="password"
                    class="form-control"
                    formControlName="password"
                    placeholder="At least 6 characters"
                    [class.is-invalid]="isInvalid('password')"
                  />
                  @if (isInvalid('password')) {
                    <div class="invalid-feedback">Password must be at least 6 characters.</div>
                  }
                </div>

                <button
                  type="submit"
                  class="btn btn-warning btn-lg w-100 fw-semibold mb-3"
                  [disabled]="submitting()"
                >
                  @if (submitting()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>Creating account...
                  } @else {
                    Create Account
                  }
                </button>
              </form>

              <p class="text-center text-muted small mb-0">
                Already have an account?
                <a routerLink="/login" class="fw-semibold text-decoration-none">Sign in</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]]
  });

  isInvalid(field: 'displayName' | 'email' | 'password'): boolean {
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

    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/recipes']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Could not complete registration.');
      }
    });
  }
}
