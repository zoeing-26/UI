import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

function passwordMatch(control: AbstractControl): ValidationErrors | null {
  const pwd = control.get('password')?.value;
  const confirm = control.get('confirmPassword')?.value;
  return pwd && confirm && pwd !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
  <div class="flex min-h-[70vh] items-center justify-center bg-[var(--surface-base)] px-6 py-12">
    <div class="w-full max-w-md rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--surface-card)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
      <p class="page-eyebrow mb-2">
        <span class="h-1.5 w-1.5 rounded-full bg-zoeing-accent"></span>
        Account recovery
      </p>
      <h1 class="page-title mb-1">Set a new password</h1>
      <p class="mb-6 text-sm text-[var(--text-muted)]">
        Choose a new password for your account.
      </p>

      @if (done()) {
        <div class="notice notice-success mb-4" role="status">
          <span class="material-icons text-[18px]">check_circle</span>
          <p class="text-sm">{{ done() }}</p>
        </div>
        <a routerLink="/login" class="btn-primary flex w-full justify-center py-3">
          <span class="material-icons text-[16px]">login</span>
          Go to sign in
        </a>
      } @else if (!hasLink) {
        <div class="notice notice-error mb-4" role="alert">
          <span class="material-icons text-[18px]">error_outline</span>
          <p class="text-sm">This reset link is incomplete or invalid. Request a new link.</p>
        </div>
        <a routerLink="/forgot-password" class="btn-primary flex w-full justify-center py-3">
          Request a new link
        </a>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              New password
            </label>
            <input
              type="password"
              formControlName="password"
              placeholder="Min. 8 characters"
              class="field"
              [class.is-invalid]="fieldError('password')"
            />
            @if (fieldError('password')) {
              <p class="mt-1 text-xs text-zoeing-danger">Password must be at least 8 characters.</p>
            }
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Confirm password
            </label>
            <input
              type="password"
              formControlName="confirmPassword"
              placeholder="Repeat password"
              class="field"
              [class.is-invalid]="mismatch() || fieldError('confirmPassword')"
            />
            @if (mismatch()) {
              <p class="mt-1 text-xs text-zoeing-danger">Passwords do not match.</p>
            }
          </div>

          @if (error()) {
            <div class="notice notice-error" role="alert">
              <span class="material-icons text-[18px]">error_outline</span>
              <p class="text-sm">{{ error() }}</p>
            </div>
          }

          <button
            type="submit"
            [disabled]="loading()"
            class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            @if (loading()) {
              <span class="material-icons text-sm animate-spin">autorenew</span>
              Saving…
            } @else {
              <span class="material-icons text-sm">lock_reset</span>
              Reset password
            }
          </button>
        </form>
      }

      <div class="mt-6 border-t border-[var(--border)] pt-5 text-center">
        <a routerLink="/login" class="text-sm font-semibold text-zoeing-primary hover:underline dark:text-zoeing-accent-light">
          Back to sign in
        </a>
      </div>
    </div>
  </div>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  loading = signal(false);
  error = signal('');
  done = signal('');
  hasLink = false;
  private uid = '';
  private token = '';

  form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordMatch });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.uid = params.get('uid') ?? '';
    this.token = params.get('token') ?? '';
    this.hasLink = !!(this.uid && this.token);
  }

  fieldError(name: string): boolean {
    const c = this.form.get(name)!;
    return c.invalid && (c.dirty || c.touched);
  }

  mismatch(): boolean {
    return !!(this.form.hasError('passwordMismatch') &&
      (this.form.get('confirmPassword')?.dirty || this.form.get('confirmPassword')?.touched));
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.error.set('');
    this.auth.resetPassword({
      uid: this.uid,
      token: this.token,
      password: this.form.controls.password.value,
    }).subscribe({
      next: res => {
        this.loading.set(false);
        this.done.set(res?.message ?? 'Password reset successful.');
      },
      error: err => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? err?.error?.error ?? 'Could not reset the password. Please try again.');
      },
    });
  }
}
