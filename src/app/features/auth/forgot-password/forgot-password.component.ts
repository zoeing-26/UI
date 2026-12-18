import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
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
      <h1 class="page-title mb-1">Forgot password?</h1>
      <p class="mb-6 text-sm text-[var(--text-muted)]">
        Enter your account email and we will send you a link to reset your password.
      </p>

      @if (sent()) {
        <div class="notice notice-success mb-4" role="status">
          <span class="material-icons text-[18px]">mark_email_read</span>
          <p class="text-sm">{{ sent() }}</p>
        </div>
        @if (resetUrl()) {
          <a [href]="resetUrl()!" class="btn-primary mb-4 flex w-full justify-center py-3">
            <span class="material-icons text-[16px]">lock_reset</span>
            Open reset link
          </a>
        }
      }

      @if (!sent()) {
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Email address
            </label>
            <input
              type="email"
              formControlName="email"
              placeholder="you@company.com"
              class="field"
              [class.is-invalid]="fieldError()"
            />
            @if (fieldError()) {
              <p class="mt-1 text-xs text-zoeing-danger">Enter a valid email address.</p>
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
              Sending…
            } @else {
              <span class="material-icons text-sm">mail</span>
              Send reset link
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
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loading = signal(false);
  error = signal('');
  sent = signal('');
  resetUrl = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  fieldError(): boolean {
    const c = this.form.controls.email;
    return c.invalid && (c.dirty || c.touched);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.error.set('');
    this.auth.requestPasswordReset(this.form.controls.email.value.trim()).subscribe({
      next: res => {
        this.loading.set(false);
        this.sent.set(res?.message ?? 'If this email is registered, a password reset link has been sent.');
        this.resetUrl.set(res?.resetUrl ?? null);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? err?.error?.error ?? 'Could not send the reset link. Please try again.');
      },
    });
  }
}
