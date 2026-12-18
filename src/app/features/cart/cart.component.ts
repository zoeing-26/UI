import {
  Component, ChangeDetectionStrategy, inject, signal, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../core/services/cart.service';
import { SafeStorageService } from '../../core/services/safe-storage.service';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';

const GST_RATE     = 0.18;
const PROMO_CODES: Record<string, number> = {
  'ZOIENG10': 0.10,
  'FLAT500':  0,       // handled as flat below
};
const FLAT_PROMOS: Record<string, number> = {
  'FLAT500': 500,
};

@Component({
  selector: 'app-cart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe, LayoutWrapperComponent],
  styles: [
    `@media (min-width: 1024px) {
      :host { display: flex; flex: 1 1 0; min-height: 0; }
      :host ::ng-deep app-layout-wrapper { display: flex; flex-direction: column; flex: 1 1 0; min-height: 0; width: 100%; }
      :host ::ng-deep app-layout-wrapper > div { flex: 1 1 0; min-height: 0; }
    }`,
  ],
  template: `
  <app-layout-wrapper layoutType="full">
    <div class="flex min-h-0 flex-1 flex-col bg-[var(--surface-base)] lg:h-full lg:flex-row">

      <!-- MAIN CONTENT: THE ORDER REGISTRY -->
      <main class="min-h-0 flex-1 p-4 sm:p-6 lg:overflow-y-auto lg:p-10">
        <div class="mx-auto max-w-5xl">

          <!-- Header -->
          <div class="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <p class="page-eyebrow mb-1.5">
                <span class="h-1.5 w-1.5 rounded-full bg-zoeing-accent"></span>
                Cart
              </p>
              <h1 class="page-title">Procurement summary</h1>
              <p class="mt-1 text-[13px] text-[var(--text-muted)]">
                {{ cart.count() }} component{{ cart.count() !== 1 ? 's' : '' }} in this request
              </p>
            </div>
            <a routerLink="/inventory"
               class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-zoeing-primary hover:text-zoeing-primary">
              <span class="material-icons text-[16px]">arrow_back</span>
              Back to inventory
            </a>
          </div>

          @if (cart.isEmpty()) {
            <!-- Empty state -->
            <div class="empty-state">
              <span class="material-icons text-5xl text-[var(--text-faint)]">shopping_cart</span>
              <p class="text-lg font-semibold text-[var(--text-primary)]">Your cart is empty</p>
              <p class="text-sm">Add components from the inventory or a manufacturer page.</p>
              <a routerLink="/inventory" class="btn-primary mt-4">
                <span class="material-icons text-[16px]">storefront</span>
                Start sourcing
              </a>
            </div>
          } @else {
            <!-- Line items -->
            <div class="panel overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[var(--border-light)] bg-[var(--surface-2)]">
                      <th class="p-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)] sm:p-4">Component</th>
                      <th class="p-3 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)] sm:p-4">Qty</th>
                      <th class="p-3 text-right text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)] sm:p-4">Unit price</th>
                      <th class="p-3 text-right text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)] sm:p-4">Line total</th>
                      <th class="p-3 sm:p-4"></th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border-light)]">
                    <!-- Material items -->
                    @for (item of cart.matItems(); track item.materialId) {
                      <tr class="hover:bg-[var(--surface-2)] transition-colors">
                        <td class="p-4">
                          <div class="flex items-center gap-4">
                            <div class="w-12 h-12 shrink-0 bg-[var(--surface-2)] rounded-lg flex items-center justify-center overflow-hidden border border-[var(--border)]">
                              @if (item.material.image) {
                                <img [src]="item.material.image" [alt]="item.material.name" class="w-full h-full object-contain p-1" />
                              } @else {
                                <span class="material-icons text-2xl text-[var(--text-faint)]">image</span>
                              }
                            </div>
                            <div class="min-w-0">
                              <p class="mb-0.5 font-mono text-xs uppercase text-[var(--text-faint)]">{{ item.material.product_code }}</p>
                              <p class="max-w-[200px] truncate text-sm font-bold text-[var(--text-primary)]">{{ item.material.name }}</p>
                              <div class="flex items-center gap-1.5 mt-1">
                                @if (item.material.industry) {
                                  <span class="rounded border border-zoeing-accent/25 bg-zoeing-accent/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-zoeing-accent-dark dark:text-zoeing-accent-light">
                                    {{ item.material.industry }}
                                  </span>
                                }
                                @if (item.material.count === 0) {
                                  <span class="flex items-center gap-0.5 rounded border border-[var(--border)] bg-[var(--surface-3)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--text-muted)]">
                                    <span class="material-icons text-[10px]">mail</span> Request by Mail
                                  </span>
                                }
                              </div>
                            </div>
                          </div>
                        </td>
                        <td class="p-4 text-center">
                          <div class="flex items-center justify-center gap-2 font-mono">
                            <button (click)="cart.updateMaterialQty(item.materialId, item.qty - 1)" [disabled]="item.qty <= 1"
                                    class="w-6 h-6 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light disabled:opacity-30 transition-colors">
                              <span class="material-icons text-xs">remove</span>
                            </button>
                            <span class="text-sm font-bold w-8 text-center">{{ item.qty }}</span>
                            <button (click)="cart.updateMaterialQty(item.materialId, item.qty + 1)"
                                    class="w-6 h-6 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light transition-colors">
                              <span class="material-icons text-xs">add</span>
                            </button>
                          </div>
                        </td>
                        <td class="p-4 text-right font-mono text-sm text-[var(--text-secondary)]">
                          @if (item.price > 0) {
                            {{ item.price | inrCurrency }}
                          } @else {
                            <span class="text-[10px] font-bold uppercase text-zoeing-accent-dark dark:text-zoeing-accent-light">Price on Request</span>
                          }
                        </td>
                        <td class="p-4 text-right font-mono text-sm font-bold text-[var(--text-primary)]">
                          @if (item.price > 0) {
                            {{ item.price * item.qty | inrCurrency }}
                          } @else {
                            —
                          }
                        </td>
                        <td class="p-4 text-right">
                          <button (click)="cart.removeMaterial(item.materialId)" class="text-[var(--text-faint)] transition-colors hover:text-zoeing-danger">
                            <span class="material-icons text-sm">delete_outline</span>
                          </button>
                        </td>
                      </tr>
                    }
                    <!-- Product items -->
                    @for (item of cart.items(); track item.productId) {
                      <tr class="hover:bg-[var(--surface-2)] transition-colors">
                        <td class="p-4">
                          <div class="flex items-center gap-4">
                            <div class="w-12 h-12 shrink-0 bg-[var(--surface-2)] rounded-lg flex items-center justify-center overflow-hidden border border-[var(--border)]">
                              <img [src]="item.product.image" [alt]="item.product.name" class="w-full h-full object-contain p-1" />
                            </div>
                            <div class="min-w-0">
                              <p class="mb-0.5 font-mono text-xs uppercase text-[var(--text-faint)]">{{ item.product.brand }}</p>
                              <p class="max-w-[200px] truncate text-sm font-bold text-[var(--text-primary)]">{{ item.product.name }}</p>
                            </div>
                          </div>
                        </td>
                        <td class="p-4 text-center">
                          <div class="flex items-center justify-center gap-2 font-mono">
                            <button (click)="cart.updateQty(item.productId, item.qty - 1)" [disabled]="item.qty <= 1"
                                    class="w-6 h-6 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light disabled:opacity-30 transition-colors">
                              <span class="material-icons text-xs">remove</span>
                            </button>
                            <span class="text-sm font-bold w-8 text-center">{{ item.qty }}</span>
                            <button (click)="cart.updateQty(item.productId, item.qty + 1)"
                                    class="w-6 h-6 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light transition-colors">
                              <span class="material-icons text-xs">add</span>
                            </button>
                          </div>
                        </td>
                        <td class="p-4 text-right font-mono text-sm text-[var(--text-secondary)]">
                          {{ item.price | inrCurrency }}
                        </td>
                        <td class="p-4 text-right font-mono text-sm font-bold text-[var(--text-primary)]">
                          {{ item.price * item.qty | inrCurrency }}
                        </td>
                        <td class="p-4 text-right">
                          <button (click)="cart.remove(item.productId)" class="text-[var(--text-faint)] transition-colors hover:text-zoeing-danger">
                            <span class="material-icons text-sm">delete_outline</span>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      </main>

      <!-- RIGHT PANE: FISCAL SUMMARY (desktop) -->
      <aside class="hidden w-96 shrink-0 flex-col overflow-y-auto border-l border-[var(--border)] bg-[var(--surface-card)] p-6 lg:flex lg:h-full lg:p-8">
        <div class="flex flex-col h-full">
          <div class="mb-8">
            <h2 class="mb-4 text-lg font-bold uppercase tracking-tight text-[var(--text-primary)]">Fiscal Summary</h2>
            <div class="space-y-3">
              <!-- Promo Code -->
              <div class="space-y-2">
                <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Promo Code</p>
                <div class="flex gap-2">
                  <input
                    type="text"
                    [(ngModel)]="promoInput"
                    placeholder="Enter code"
                    class="field flex-1"
                    (keyup.enter)="applyPromo()"
                  />
                  <button
                    class="px-4 py-2 text-xs font-bold rounded-lg transition-colors"
                    [class]="promoApplied()
                      ? 'bg-zoeing-success/15 text-zoeing-success'
                      : 'bg-zoeing-primary text-white hover:bg-zoeing-primary-light'"
                    (click)="applyPromo()"
                  >
                    {{ promoApplied() ? 'Applied' : 'Apply' }}
                  </button>
                </div>
                @if (promoError()) {
                  <p class="mt-1 text-[11px] text-zoeing-danger">{{ promoError() }}</p>
                }
                @if (promoApplied()) {
                  <p class="mt-1 flex items-center gap-1 text-[11px] text-zoeing-success">
                    <span class="material-icons text-[13px]">check_circle</span>
                    {{ activePromo() }} applied — {{ promoLabel() }} off
                  </p>
                }
              </div>
            </div>
          </div>

          <div class="flex-1"></div>

          <!-- Calculation Block -->
          <div class="space-y-4">
            <div class="space-y-2">
              <div class="flex justify-between text-sm font-medium text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span class="font-mono">{{ subtotal() | inrCurrency }}</span>
              </div>
              @if (discount() > 0) {
                <div class="flex justify-between text-sm font-medium text-zoeing-success">
                  <span>Promo Discount</span>
                  <span class="font-mono">− {{ discount() | inrCurrency }}</span>
                </div>
              }
              <div class="flex justify-between text-sm font-medium text-[var(--text-secondary)]">
                <span>GST (18%)</span>
                <span class="font-mono">{{ gst() | inrCurrency }}</span>
              </div>
            </div>
            <div class="flex items-baseline justify-between border-t border-[var(--border)] pt-4">
              <span class="text-lg font-bold uppercase tracking-tight text-[var(--text-primary)]">Grand Total</span>
              <span class="font-mono font-display text-3xl font-black text-zoeing-accent-dark dark:text-zoeing-accent-light">
                {{ grandTotal() | inrCurrency }}
              </span>
            </div>
            @if (priceOnRequestCount() > 0) {
              <div class="notice notice-warn flex items-start gap-2">
                <span class="material-icons shrink-0 text-sm">warning</span>
                <p class="text-[10px] font-medium leading-relaxed">
                  {{ priceOnRequestCount() }} item{{ priceOnRequestCount() !== 1 ? 's' : '' }} marked "Price on Request" are excluded from the total calculations.
                </p>
              </div>
            }
          </div>

          <!-- Actions -->
          <div class="mt-8 space-y-3">
            <button
              class="flex w-full items-center justify-center gap-2 rounded-lg bg-zoeing-accent py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(217,119,6,0.25)] transition hover:bg-zoeing-accent-dark"
              (click)="requestQuote()"
            >
              <span class="material-icons text-base">description</span>
              Request technical quote
            </button>
            <button
              class="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] py-3 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)]"
              (click)="cart.clear()"
            >
              <span class="material-icons text-base">delete_sweep</span>
              Clear cart
            </button>
          </div>
        </div>
      </aside>

      <!-- FISCAL SUMMARY (mobile) -->
      @if (!cart.isEmpty()) {
        <section class="border-t border-[var(--border)] bg-[var(--surface-card)] p-4 sm:p-6 lg:hidden">
          <h2 class="text-sm font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">Summary</h2>
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex justify-between text-[var(--text-secondary)]">
              <dt>Subtotal</dt><dd class="font-mono">{{ subtotal() | inrCurrency }}</dd>
            </div>
            @if (discount() > 0) {
              <div class="flex justify-between text-zoeing-success">
                <dt>Promo discount</dt><dd class="font-mono">− {{ discount() | inrCurrency }}</dd>
              </div>
            }
            <div class="flex justify-between text-[var(--text-secondary)]">
              <dt>GST (18%)</dt><dd class="font-mono">{{ gst() | inrCurrency }}</dd>
            </div>
            <div class="flex items-baseline justify-between border-t border-[var(--border)] pt-2">
              <dt class="font-bold text-[var(--text-primary)]">Grand total</dt>
              <dd class="font-display text-2xl font-bold text-zoeing-primary dark:text-zoeing-accent-light">{{ grandTotal() | inrCurrency }}</dd>
            </div>
          </dl>
          @if (priceOnRequestCount() > 0) {
            <p class="notice notice-warn mt-3">
              <span class="material-icons text-[16px]">info</span>
              {{ priceOnRequestCount() }} item{{ priceOnRequestCount() !== 1 ? 's' : '' }} marked "Price on Request" are not included in the total.
            </p>
          }
          <button
            class="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-zoeing-accent py-3.5 text-sm font-bold text-white transition hover:bg-zoeing-accent-dark"
            (click)="requestQuote()"
          >
            <span class="material-icons text-base">description</span>
            Request technical quote
          </button>
        </section>
      }
    </div>
  </app-layout-wrapper>
  `,
})
export class CartComponent {
  protected cart   = inject(CartService);
  private   router = inject(Router);
  private   storage = inject(SafeStorageService);

  promoInput  = '';
  activePromo = signal<string | null>(null);
  promoError  = signal<string | null>(null);

  readonly promoApplied   = computed(() => this.activePromo() !== null);
  readonly promoLabel     = computed(() => {
    const code = this.activePromo();
    if (!code) return '';
    if (FLAT_PROMOS[code]) return `₹${FLAT_PROMOS[code]}`;
    return `${(PROMO_CODES[code] * 100).toFixed(0)}%`;
  });

  readonly subtotal = computed(() => this.cart.total());

  readonly discount = computed(() => {
    const code = this.activePromo();
    if (!code) return 0;
    if (FLAT_PROMOS[code]) return Math.min(FLAT_PROMOS[code], this.subtotal());
    const rate = PROMO_CODES[code] ?? 0;
    return Math.round(this.subtotal() * rate);
  });

  readonly afterDiscount  = computed(() => Math.max(0, this.subtotal() - this.discount()));
  readonly gst            = computed(() => Math.round(this.afterDiscount() * GST_RATE));
  readonly grandTotal     = computed(() => this.afterDiscount() + this.gst());

  readonly priceOnRequestCount = computed(() =>
    this.cart.matItems().filter(i => i.price === 0).length
  );

  applyPromo(): void {
    const code = this.promoInput.trim().toUpperCase();
    if (!code) { this.promoError.set('Please enter a promo code.'); return; }
    if (PROMO_CODES[code] !== undefined || FLAT_PROMOS[code] !== undefined) {
      this.activePromo.set(code);
      this.promoError.set(null);
    } else {
      this.promoError.set('Invalid promo code.');
      this.activePromo.set(null);
    }
  }

  requestQuote(): void {
    const quoteItems = this.cart.matItems().map(i => ({
      id: i.materialId,
      name: i.material.name,
      product_code: i.material.product_code,
      image: i.material.image,
      price: i.price,
      qty: i.qty,
    }));
    this.storage.setItem('quoteItems', JSON.stringify(quoteItems));
    this.router.navigate(['/quote']);
  }
}
