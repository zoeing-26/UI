import {
  Component, ChangeDetectionStrategy, inject, output, input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { InrCurrencyPipe } from '../../pipes/inr-currency.pipe';
import { LazyImageDirective } from '../../directives/lazy-image.directive';
import { CartService } from '../../../core/services/cart.service';
import { SafeStorageService } from '../../../core/services/safe-storage.service';
import { LanguageService } from '../../../core/services/language.service';
import { Product } from '../../../models/product.model';

@Component({
  selector: 'app-product-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, InrCurrencyPipe, LazyImageDirective],
  template: `
    <article
      class="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--surface-card)] shadow-[var(--shadow-sm)] transition duration-200 hover:-translate-y-0.5 hover:border-zoeing-steel/50 hover:shadow-[var(--shadow-md)]"
      (click)="cardClicked.emit(product())"
    >
      <!-- Image -->
      <div class="relative flex items-center justify-center overflow-hidden bg-[var(--surface-2)]"
           style="height: 168px;">
        <img
          appLazyImage
          [src]="product().image"
          [alt]="product().name"
          class="h-full w-full object-contain p-4 transition-transform duration-200 group-hover:scale-[1.04]"
        />
        @if (product().series === 'economy') {
          <span class="absolute left-2 top-2 rounded bg-zoeing-accent px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-white">
            Eco
          </span>
        }
        @if (product().discountPercent) {
          <span class="absolute right-2 top-2 rounded bg-zoeing-danger px-1.5 py-0.5 text-[9px] font-bold text-white">
            -{{ product().discountPercent }}%
          </span>
        }
      </div>

      <!-- Content -->
      <div class="flex flex-1 flex-col gap-1.5 p-3.5">
        @if (product().brand) {
          <p class="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-faint)]">
            {{ product().brand }}
          </p>
        }

        <h3 class="line-clamp-2 flex-1 text-[14px] font-semibold leading-snug text-[var(--text-primary)]">
          {{ product().name }}
        </h3>

        @if (product().series === 'economy') {
          <p class="text-[10px] font-semibold text-zoeing-accent-dark dark:text-zoeing-accent-light">Economy Series</p>
        }

        <!-- Price + actions -->
        <div class="mt-auto flex items-end justify-between gap-2 pt-1">
          <div class="min-w-0">
            @if (product().originalPrice && product().originalPrice! > product().price) {
              <p class="text-[10px] text-[var(--text-faint)] line-through">
                {{ product().originalPrice | inrCurrency }}
              </p>
            }
            <p class="truncate font-display text-[17px] font-bold leading-tight text-zoeing-primary dark:text-zoeing-accent-light">
              {{ lang.t('price_from') }} {{ product().price | inrCurrency }}
            </p>
          </div>

          <div class="flex shrink-0 gap-1.5">
            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-zoeing-steel/40 text-zoeing-primary transition-colors hover:bg-zoeing-primary hover:text-white dark:border-zoeing-accent/40 dark:text-zoeing-accent-light dark:hover:bg-zoeing-accent dark:hover:text-zoeing-primary-dark"
              (click)="onQuote($event)"
              [title]="lang.t('request_quote')"
              [attr.aria-label]="lang.t('request_quote')"
            >
              <span class="material-icons text-[17px]">description</span>
            </button>

            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-zoeing-accent text-white transition-colors hover:bg-zoeing-accent-dark"
              (click)="onAddToCart($event)"
              [title]="lang.t('add_to_cart')"
              [attr.aria-label]="lang.t('add_to_cart')"
            >
              <span class="material-icons text-[17px]">add</span>
            </button>
          </div>
        </div>

        <!-- Stock -->
        <p class="flex items-center gap-1.5 text-[11px] font-medium" [class]="product().inStock ? 'text-zoeing-success' : 'text-zoeing-danger'">
          <span class="h-1.5 w-1.5 rounded-full" [class]="product().inStock ? 'bg-zoeing-success' : 'bg-zoeing-danger'"></span>
          {{ product().inStock ? lang.t('in_stock') : lang.t('out_of_stock') }}
        </p>
      </div>
    </article>
  `,
})
export class ProductCardComponent {
  product = input.required<Product>();
  cardClicked = output<Product>();

  protected cart    = inject(CartService);
  protected lang    = inject(LanguageService);
  private router    = inject(Router);
  private storage   = inject(SafeStorageService);

  onAddToCart(event: Event): void {
    event.stopPropagation();
    this.cart.add(this.product());
  }

  onQuote(event: Event): void {
    event.stopPropagation();
    // Store the product for the quote page (browser-only — user-triggered)
    let quoteItems: Array<Record<string, unknown>> = [];
    try {
      quoteItems = JSON.parse(this.storage.getItem('quoteItems') || '[]') as Array<Record<string, unknown>>;
    } catch { quoteItems = []; }
    const existingItem = quoteItems.find(item =>
      (item['product'] as Product | undefined)?.id === this.product().id);

    if (!existingItem) {
      quoteItems.push({
        product: this.product(),
        quantity: 1,
        notes: ''
      });
      this.storage.setItem('quoteItems', JSON.stringify(quoteItems));
    }

    // Navigate to quote page
    this.router.navigate(['/quote']);
  }
}
