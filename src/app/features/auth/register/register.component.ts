import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { LogoComponent } from '../../../shared/components/logo/logo.component';

function passwordMatch(control: AbstractControl): ValidationErrors | null {
  const pwd = control.get('password')?.value;
  const confirm = control.get('confirmPassword')?.value;
  return pwd && confirm && pwd !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LogoComponent],
  template: `
  <div class="flex min-h-[70vh]">

    <!-- Left brand panel -->
    <div class="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-br from-zoeing-primary-dark via-zoeing-primary to-zoeing-primary-dark px-10 py-12 text-white lg:flex">
      <div>
        <a routerLink="/" class="mb-12 flex items-center gap-3">
          <app-logo [primaryColor]="'#ffffff'" size="md" class="logo-on-dark h-12 w-auto max-w-[210px]"></app-logo>
        </a>
        <h1 class="mb-4 font-display text-[2.35rem] font-bold leading-[1.1] tracking-[-0.03em]">
          Sourcing account<br>for engineers and<br>procurement teams
        </h1>
        <p class="mb-8 text-sm leading-6 text-white/70">
          Competitive pricing, instant RFQ, free 3D CAD downloads and dedicated technical support.
        </p>
        <ul class="space-y-3">
          @for (point of highlights; track point.icon) {
            <li class="flex items-center gap-3 text-sm text-white/80">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                <span class="material-icons text-[18px] text-zoeing-accent-light">{{ point.icon }}</span>
              </span>
              {{ point.text }}
            </li>
          }
        </ul>
      </div>
      <p class="text-xs text-white/40">&copy; {{ year }} ZO-Industrial Engineering Supplies</p>
    </div>

    <!-- Right form panel -->
    <div class="flex flex-1 flex-col items-center justify-center bg-[var(--surface-card)] px-6 py-12">

      <!-- Mobile logo -->
      <a routerLink="/" class="mb-8 flex items-center gap-2 lg:hidden">
        <app-logo [primaryColor]="'#0b2e3b'" size="sm" class="logo-auto h-10 w-auto max-w-[170px]"></app-logo>
      </a>

      <div class="w-full max-w-sm">
        <h2 class="mb-1 font-display text-3xl font-bold text-[var(--text-primary)]">Create account</h2>
        <p class="mb-8 text-sm text-[var(--text-muted)]">
          Already have an account?
          <a routerLink="/login" class="font-semibold text-zoeing-primary hover:underline dark:text-zoeing-accent-light">
            Sign in
          </a>
        </p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">

          <!-- Full Name -->
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Full Name <span class="text-zoeing-danger">*</span>
            </label>
            <input
              type="text"
              formControlName="name"
              placeholder="Rajesh Kumar"
              class="field"
              [class.is-invalid]="fieldError('name')"
            />
            @if (fieldError('name')) {
              <p class="mt-1 text-xs text-zoeing-danger">Full name is required.</p>
            }
          </div>

          <!-- Email -->
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Work Email <span class="text-zoeing-danger">*</span>
            </label>
            <input
              type="email"
              formControlName="email"
              placeholder="you@company.com"
              class="field"
              [class.is-invalid]="fieldError('email')"
            />
            @if (fieldError('email')) {
              <p class="mt-1 text-xs text-zoeing-danger">Enter a valid email address.</p>
            }
          </div>

          <!-- Company + GST row -->
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Company
              </label>
              <input
                type="text"
                formControlName="company"
                placeholder="Acme Industries"
                class="field"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                GST No.
              </label>
              <input
                type="text"
                formControlName="gstNumber"
                placeholder="22AAAAA0000A1Z5"
                class="field"
              />
            </div>
          </div>

          <!-- Password -->
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Password <span class="text-zoeing-danger">*</span>
            </label>
            <div class="relative">
              <input
                [type]="showPwd() ? 'text' : 'password'"
                formControlName="password"
                placeholder="Min. 8 characters"
                class="field pr-10"
                [class.is-invalid]="fieldError('password')"
              />
              <button type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)] transition-colors hover:text-[var(--text-primary)]"
                (click)="showPwd.set(!showPwd())"
                aria-label="Show or hide password">
                <span class="material-icons text-lg">{{ showPwd() ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            @if (fieldError('password')) {
              <p class="mt-1 text-xs text-zoeing-danger">Password must be at least 8 characters.</p>
            }
          </div>

          <!-- Confirm Password -->
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Confirm Password <span class="text-zoeing-danger">*</span>
            </label>
            <div class="relative">
              <input
                [type]="showConfirm() ? 'text' : 'password'"
                formControlName="confirmPassword"
                placeholder="Repeat password"
                class="field pr-10"
                [class.is-invalid]="mismatch() || fieldError('confirmPassword')"
              />
              <button type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)] transition-colors hover:text-[var(--text-primary)]"
                (click)="showConfirm.set(!showConfirm())"
                aria-label="Show or hide confirm password">
                <span class="material-icons text-lg">{{ showConfirm() ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            @if (mismatch()) {
              <p class="mt-1 text-xs text-zoeing-danger">Passwords do not match.</p>
            }
          </div>

          <!-- API error -->
          @if (error()) {
            <div class="notice notice-error" role="alert">
              <span class="material-icons text-[18px]">error_outline</span>
              <p class="text-sm">{{ error() }}</p>
            </div>
          }

          <!-- Submit -->
          <button
            type="submit"
            [disabled]="loading()"
            class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            @if (loading()) {
              <span class="material-icons text-sm animate-spin">autorenew</span>
              Creating account…
            } @else {
              <span class="material-icons text-sm">person_add</span>
              Create account
            }
          </button>

        </form>

        <div class="mt-8 border-t border-[var(--border)] pt-6 text-center">
          <p class="text-xs text-[var(--text-faint)]">
            By registering you agree to ZO-Industrial's
            <a href="#" class="underline hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">Terms of Service</a>
            and
            <a href="#" class="underline hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>

  </div>
  `,
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly year = new Date().getFullYear();
  loading = signal(false);
  error = signal('');
  showPwd = signal(false);
  showConfirm = signal(false);

  form = this.fb.nonNullable.group({
    name:            ['', Validators.required],
    email:           ['', [Validators.required, Validators.email]],
    company:         [''],
    gstNumber:       [''],
    password:        ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordMatch });

  readonly highlights = [
    { icon: 'request_quote',  text: 'Instant RFQ — get quotes in under 24 hours' },
    { icon: 'inventory_2',    text: 'In-stock Economy Series with same-day dispatch' },
    { icon: 'view_in_ar',     text: 'Free 3D CAD & technical drawings download' },
    { icon: 'verified',       text: 'GST invoicing and order history tracking' },
  ];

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
    if (this.form.invalid) return;

    const { confirmPassword, ...payload } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');

    this.auth.register(payload).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.error.set(err?.error?.message ?? err?.error?.error ?? 'Registration failed. Please try again.');
        this.loading.set(false);
      },
    });
  }
}
