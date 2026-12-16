import { Component, ChangeDetectionStrategy, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { InrCurrencyPipe } from '../../pipes/inr-currency.pipe';
import { CartService } from '../../../core/services/cart.service';
import { SafeStorageService } from '../../../core/services/safe-storage.service';
import { GeoLocationService, isMaterialBlocked } from '../../../core/services/geo-location.service';
import { ApiMaterial } from '../../../models/product.model';

@Component({
  selector: 'app-material-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, InrCurrencyPipe],
  template: `
    <article
      class="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--surface-card)] shadow-[var(--shadow-sm)] transition duration-200 hover:-translate-y-0.5 hover:border-zoeing-steel/50 hover:shadow-[var(--shadow-md)]"
      (click)="onCardClick()"
    >
      <!-- Image -->
      <div class="relative flex items-center justify-center overflow-hidden bg-[var(--surface-2)]" style="height: 168px;">
        @if (mat().image) {
          <img
            [src]="mat().image!"
            [alt]="mat().name"
            class="h-full w-full object-contain p-4 transition-transform duration-200 group-hover:scale-[1.04]"
            loading="lazy"
          />
        } @else {
          <div class="flex flex-col items-center gap-1 select-none text-[var(--text-faint)]">
            <span class="material-icons text-3xl">precision_manufacturing</span>
            <span class="text-[10px] uppercase tracking-[0.16em]">No image</span>
          </div>
        }

        @if (blocked()) {
          <span class="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-zoeing-danger px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white">
            <span class="material-icons text-[11px]">public_off</span> Blocked
          </span>
        }
      </div>

      <!-- Body -->
      <div class="flex flex-1 flex-col gap-2 p-3.5">
        <div class="flex items-center justify-between gap-2">
          <p class="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-faint)]">
            {{ mat().product_code }}
          </p>
          @if (inStock()) {
            <span class="shrink-0 rounded-full bg-zoeing-success/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-zoeing-success">
              In stock
            </span>
          }
        </div>

        <h3 class="line-clamp-2 text-[14px] font-semibold leading-snug text-[var(--text-primary)]">
          {{ mat().name || mat().product_code }}
        </h3>

        @if (mat().industry) {
          <p class="truncate text-[11px] font-medium text-zoeing-accent-dark dark:text-zoeing-accent-light">
            {{ mat().industry }}
          </p>
        }

        <div class="mt-auto flex items-end justify-between gap-2 pt-1">
          @if (mat().price) {
            <div>
              <p class="text-[10px] text-[var(--text-faint)]">Price from</p>
              <p class="font-display text-[17px] font-bold leading-tight text-zoeing-primary dark:text-zoeing-accent-light">
                {{ mat().price! | inrCurrency }}
              </p>
            </div>
          } @else {
            <p class="text-[11px] italic text-[var(--text-muted)]">Price on request</p>
          }
          @if (inStock() && !blocked()) {
            <span class="shrink-0 text-[10px] font-semibold text-zoeing-success">{{ mat().count }} units</span>
          }
        </div>

        <div class="pt-1">
          @if (blocked()) {
            <p class="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <span class="material-icons text-[13px]">public_off</span>
              Not available in {{ regionName() }}
            </p>
          } @else if (!inStock()) {
            <button
              type="button"
              class="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-zoeing-steel/40 px-3 text-[11px] font-bold text-zoeing-primary transition-colors hover:bg-zoeing-primary hover:text-white dark:border-zoeing-accent/40 dark:text-zoeing-accent-light dark:hover:bg-zoeing-accent dark:hover:text-zoeing-primary-dark"
              (click)="onRequestMail(); $event.stopPropagation()"
            >
              <span class="material-icons text-[15px]">mail</span>
              Request by mail
            </button>
          } @else {
            <p class="text-[11px] font-medium text-[var(--text-muted)]">Ready to dispatch</p>
          }
        </div>
      </div>
    </article>
  `,
})
export class MaterialCardComponent {
  mat = input.required<ApiMaterial>();

  private cart    = inject(CartService);
  private router  = inject(Router);
  private storage = inject(SafeStorageService);
  private geo     = inject(GeoLocationService);

  protected inStock       = computed(() => (this.mat().count ?? 0) > 0);
  /** Region blocking: material must not be offered in the visitor's country. */
  protected blocked       = computed(() => isMaterialBlocked(this.mat(), this.geo.country(), this.geo.blockedIds()));
  protected regionName    = computed(() => this.geo.countryName() || 'your region');
  protected addedFeedback = signal(false);

  onCardClick(): void {
    if (this.blocked()) return;
    this.router.navigate(['/material', this.mat().id], { state: { material: this.mat() } });
  }

  onAddToCart(): void {
    this.cart.addMaterial(this.mat());
    this.addedFeedback.set(true);
    // User-triggered → browser-only; timeout runs only after hydration
    setTimeout(() => this.addedFeedback.set(false), 1500);
  }

  onQuote(): void {
    const m = this.mat();
    const storage = this.storage;
    let items: Array<Record<string, unknown>> = [];
    try {
      items = JSON.parse(storage.getItem('quoteItems') || '[]') as Array<Record<string, unknown>>;
    } catch { items = []; }
    const exists = items.find(i => i['id'] === m.id);
    if (!exists) {
      items.push({
        id: m.id, name: m.name, product_code: m.product_code,
        image: m.image, price: m.price ?? 0, qty: 1, industry: m.industry,
      });
      storage.setItem('quoteItems', JSON.stringify(items));
    }
    this.router.navigate(['/quote']);
  }

  onRequestMail(): void {
    this.cart.addMaterial(this.mat());
    this.router.navigate(['/cart']);
  }
}
