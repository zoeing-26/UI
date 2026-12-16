import {
  Component, ChangeDetectionStrategy, inject, signal, computed, OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { GeoLocationService, isMaterialBlocked } from '../../core/services/geo-location.service';
import { ApiMaterial } from '../../models/product.model';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';

@Component({
  selector: 'app-material-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, InrCurrencyPipe, LayoutWrapperComponent],
  template: `
  <app-layout-wrapper layoutType="full">
    <div class="flex min-h-screen flex-col bg-[var(--surface-base)] lg:h-screen lg:flex-row lg:overflow-hidden">
      @if (!regionBlocked()) {
      <aside class="relative hidden w-[38%] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface-card)] lg:flex">
        <div class="relative z-10 flex flex-1 items-center justify-center p-10">
          @if (material()?.image) {
            <img [src]="material()!.image!" [alt]="material()!.name" class="max-h-[70vh] w-full object-contain transition-transform duration-500 hover:scale-105" />
          } @else {
            <div class="flex select-none flex-col items-center gap-3 text-[var(--text-faint)]">
              <span class="material-icons text-8xl">precision_manufacturing</span>
              <span class="font-mono text-xs uppercase tracking-[0.16em]">No image available</span>
            </div>
          }
        </div>
        <div class="absolute left-6 top-6 z-20 flex flex-col items-start gap-2">
          @if (material()?.industry) {
            <span class="rounded bg-zoeing-accent px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm">
              {{ material()!.industry }}
            </span>
          }
          @if (isEconomySeries()) {
            <span class="rounded bg-zoeing-primary px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm">
              Economy series
            </span>
          }
        </div>
      </aside>
      }

      <main class="relative flex-1 lg:overflow-y-auto">
        <div class="mx-auto max-w-3xl p-4 sm:p-6 lg:p-10">
          <nav class="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-faint)]">
            <button (click)="goBack()" class="flex items-center gap-1 rounded transition-colors hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">
              <span class="material-icons text-[16px]">arrow_back</span> Back
            </button>
            @if (material()?.category) {
              <span class="material-icons text-[12px]">chevron_right</span>
              <a [routerLink]="['/product-list']" [queryParams]="{ category: material()!.category }" class="hover:text-zoeing-primary dark:hover:text-zoeing-accent-light transition-colors">{{ material()!.category }}</a>
            }
            @if (material()?.sub_category) {
              <span class="material-icons text-[12px]">chevron_right</span>
              <a [routerLink]="['/product-list']" [queryParams]="{ category: material()!.category, subCategory: material()!.sub_category }" class="hover:text-zoeing-primary dark:hover:text-zoeing-accent-light transition-colors">{{ material()!.sub_category }}</a>
            }
            <span class="material-icons text-[12px]">chevron_right</span>
            <span class="max-w-[200px] truncate text-[var(--text-secondary)]">{{ material()?.name }}</span>
          </nav>

          @if (loading()) {
            <div class="space-y-8 animate-pulse">
              <div class="h-12 bg-[var(--surface-3)] rounded w-3/4"></div>
              <div class="h-4 bg-[var(--surface-3)] rounded w-1/4"></div>
              <div class="h-64 bg-[var(--surface-3)] rounded-xl"></div>
              <div class="grid grid-cols-2 gap-4">
                <div class="h-32 bg-[var(--surface-3)] rounded-xl"></div>
                <div class="h-32 bg-[var(--surface-3)] rounded-xl"></div>
              </div>
            </div>
          } @else if (notFound()) {
            <div class="flex flex-col items-center justify-center py-24 text-[var(--text-faint)]">
              <span class="material-icons text-6xl mb-4">inventory_2</span>
              <p class="text-xl font-semibold mb-2">Product not found</p>
              <a routerLink="/inventory" class="btn-primary">Browse Inventory</a>
            </div>
          } @else if (regionBlocked()) {
            <div class="flex flex-col items-center justify-center py-24 text-center">
              <div class="mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-zoeing-danger/30 bg-zoeing-danger/10">
                <span class="material-icons text-4xl text-zoeing-danger">public_off</span>
              </div>
              <p class="text-xl font-semibold mb-2 text-[var(--text-primary)]">Not available in your region</p>
              <p class="mb-8 max-w-md text-sm text-[var(--text-muted)]">
                {{ material()!.name || material()!.product_code }} cannot be offered in
                {{ regionName() }}. Our team can suggest suitable alternatives.
              </p>
              <div class="flex flex-wrap items-center justify-center gap-3">
                <a routerLink="/inventory" class="btn-primary">Browse Inventory</a>
                <a routerLink="/brand" class="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)]">
                  <span class="material-icons text-base">factory</span> Manufacturers
                </a>
              </div>
            </div>
          } @else if (material()) {
            <div class="space-y-6">
              <div class="space-y-2 border-b border-[var(--border)] pb-4">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-faint)]">{{ material()!.product_code }}</span>
                  <span class="chip chip-accent">
                    <span class="material-icons text-[12px]">verified</span>
                    Verified grade
                  </span>
                </div>
                <h1 class="page-title">{{ material()!.name || material()!.product_code }}</h1>
              </div>

              <div class="space-y-4">
                <section class="panel panel-pad">
                  <h2 class="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
                    <span class="material-icons text-[16px]">description</span> Technical description
                  </h2>
                  @if (material()!.description) {
                    <p class="whitespace-pre-line text-sm leading-6 text-[var(--text-secondary)]">{{ material()!.description }}</p>
                  } @else {
                    <p class="text-sm italic text-[var(--text-muted)]">No detailed description available for this component.</p>
                  }
                </section>

                <section class="panel overflow-hidden">
                  <div class="panel-head">
                    <span class="flex items-center gap-2">
                      <span class="material-icons text-[16px]">fact_check</span> Specifications
                    </span>
                  </div>
                  <table class="w-full text-left text-sm">
                    <tbody class="divide-y divide-[var(--border-light)]">
                      @for (spec of specifications(); track spec.label) {
                        <tr class="transition-colors hover:bg-[var(--surface-2)]">
                          <th scope="row" class="w-2/5 px-4 py-2.5 text-left font-medium text-[var(--text-muted)]">{{ spec.label }}</th>
                          <td class="px-4 py-2.5 font-mono text-[var(--text-primary)]">{{ spec.value }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </section>

                @if (attachments().length > 0) {
                  <section class="panel panel-pad">
                    <h2 class="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
                      <span class="material-icons text-[16px]">attach_file</span> Documentation
                    </h2>
                    <div class="flex flex-wrap gap-2">
                      @for (url of attachments(); track url; let i = $index) {
                        <a [href]="url" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-zoeing-primary transition-colors hover:border-zoeing-primary dark:text-zoeing-accent-light">
                          <span class="material-icons text-[16px] text-zoeing-danger">picture_as_pdf</span>
                          Datasheet {{ i + 1 }}
                        </a>
                      }
                    </div>
                  </section>
                }
              </div>
            </div>
          }
        </div>
      </main>

      @if (!regionBlocked()) {
      <aside class="hidden w-80 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface-card)] p-6 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
        <div class="space-y-6">
          <div class="space-y-2">
            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">Unit price</p>
            @if (material()?.price) {
              <p class="font-display text-3xl font-bold text-zoeing-primary dark:text-zoeing-accent-light">{{ material()!.price | inrCurrency }}</p>
              <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Excludes GST (18%). Bulk pricing on request.
              </p>
            } @else {
              <p class="font-display text-xl font-bold text-[var(--text-primary)]">Price on request</p>
              <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Contact our technical team for volume pricing.
              </p>
            }
          </div>

          <div class="space-y-3 border-t border-[var(--border)] pt-4">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">Quantity</span>
              <span class="font-mono text-[11px] text-[var(--text-faint)]">{{ material()?.count }} available</span>
            </div>
            <div class="flex items-center overflow-hidden rounded-lg border border-[var(--border)]">
              <button (click)="decreaseQty()" class="flex h-11 w-11 items-center justify-center text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)]" aria-label="Decrease quantity">
                <span class="material-icons text-lg">remove</span>
              </button>
              <span class="flex-1 text-center font-mono font-bold">{{ qty() }}</span>
              <button (click)="increaseQty()" class="flex h-11 w-11 items-center justify-center text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)]" aria-label="Increase quantity">
                <span class="material-icons text-lg">add</span>
              </button>
            </div>

            <div class="flex flex-col gap-2">
              @if (inStock()) {
                <button (click)="onAddToCart()" [class]="addedFeedback() ? 'bg-zoeing-success' : 'bg-zoeing-primary hover:bg-zoeing-primary-light'" class="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold text-white transition-colors">
                  <span class="material-icons text-[18px]">{{ addedFeedback() ? 'check_circle' : 'add_shopping_cart' }}</span>
                  {{ addedFeedback() ? 'Added to cart' : 'Add to cart' }}
                </button>
              } @else {
                <button (click)="onRequestMail()" class="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-zoeing-primary text-sm font-bold text-white transition-colors hover:bg-zoeing-primary-light">
                  <span class="material-icons text-[18px]">mail</span>
                  Request by mail
                </button>
              }
              <button (click)="onQuote()" class="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-zoeing-accent text-sm font-bold text-white transition-colors hover:bg-zoeing-accent-dark">
                <span class="material-icons text-[18px]">description</span>
                Request technical quote
              </button>
            </div>
          </div>

          <ul class="space-y-2 border-t border-[var(--border)] pt-4">
            <li class="flex items-center gap-2.5 text-[12px] text-[var(--text-secondary)]">
              <span class="material-icons text-[17px] text-zoeing-success">verified_user</span> Quality assured compliance
            </li>
            <li class="flex items-center gap-2.5 text-[12px] text-[var(--text-secondary)]">
              <span class="material-icons text-[17px] text-zoeing-primary dark:text-zoeing-accent-light">local_shipping</span> Express dispatch logistics
            </li>
            <li class="flex items-center gap-2.5 text-[12px] text-[var(--text-secondary)]">
              <span class="material-icons text-[17px] text-zoeing-accent">support_agent</span> Expert sourcing support
            </li>
          </ul>
        </div>
      </aside>
      }

      @if (!regionBlocked()) {
      <div class="lg:hidden flex flex-col p-6 space-y-8">
        <div class="panel flex min-h-64 items-center justify-center p-4">
          @if (material()?.image) {
            <img [src]="material()!.image!" [alt]="material()!.name" class="object-contain max-h-64" />
          } @else {
            <span class="material-icons text-6xl text-[var(--text-faint)]">precision_manufacturing</span>
          }
        </div>

        <div class="space-y-6">
          <h1 class="page-title">{{ material()?.name }}</h1>
          <div class="panel space-y-4 p-6">
            <div class="flex items-baseline gap-2 mb-4">
              <p class="font-display text-2xl font-black text-zoeing-primary dark:text-zoeing-accent-light">{{ material()?.price | inrCurrency }}</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="flex flex-1 items-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-card)]">
                <button (click)="decreaseQty()" class="px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-3)]"><span class="material-icons text-sm">remove</span></button>
                <span class="flex-1 text-center font-bold">{{ qty() }}</span>
                <button (click)="increaseQty()" class="px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-3)]"><span class="material-icons text-sm">add</span></button>
              </div>
            </div>
            <button (click)="onAddToCart()" class="w-full rounded-lg bg-zoeing-primary py-3 font-bold text-white transition-colors hover:bg-zoeing-primary-light dark:bg-zoeing-primary-light dark:hover:bg-zoeing-primary">Add to Cart</button>
            <button (click)="onQuote()" class="w-full rounded-lg bg-zoeing-accent py-3 font-bold text-white transition-colors hover:bg-zoeing-accent-dark">Request Quote</button>
          </div>
        </div>
      </div>
      }
    </div>
  </app-layout-wrapper>
  `,

})
export class MaterialDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productService = inject(ProductService);
  private cart = inject(CartService);
  private geo = inject(GeoLocationService);

  material = signal<ApiMaterial | null>(null);
  loading = signal(true);
  notFound = signal(false);
  addedFeedback = signal(false);
  qty = signal(1);

  inStock = computed(() => (this.material()?.count ?? 0) > 0);
  /** Region blocking: this material must not be offered in the visitor's country. */
  readonly regionBlocked = computed(() => {
    const m = this.material();
    return !!m && isMaterialBlocked(m, this.geo.country(), this.geo.blockedIds());
  });
  protected readonly regionName = computed(() => this.geo.countryName() || 'your country');

  readonly isEconomySeries = computed(() => {
    const m = this.material();
    return m?.industry === 'Economy Series' || m?.description?.toLowerCase().includes('economy series');
  });

  readonly specifications = computed(() => {
    const m = this.material();
    if (!m) return [];
    return [
      { label: 'Product Code', value: m.product_code },
      { label: 'Manufacturer/Brand', value: m.brand || 'ZO-Industrial Engineering Supplies' },
      { label: 'Category', value: m.category || 'General' },
      { label: 'Sub-Category', value: m.sub_category || 'General' },
      { label: 'Industrial Sector', value: m.industry || 'General Manufacturing' },
      { label: 'Availability', value: this.inStock() ? `${m.count} units in stock` : 'Out of Stock' },
      { label: 'Price', value: m.price ? `${m.price} (Excl. GST)` : 'On Request' },
    ];
  });

  readonly attachments = computed(() => {
    const m = this.material();
    if (!m) return [];
    const urls = [m.attachment_1, m.attachment_2, m.attachment_3, m.attachment_4];
    return urls.filter((u): u is string => !!u);
  });

  ngOnInit(): void {
    // SSR guard: `history` is browser-only. On the server we skip the
    // navigation-state shortcut and fetch from the API, so product pages are
    // server-rendered with real data (good for SEO) and cached in ng-state.
    if (typeof history !== 'undefined') {
      const state = history.state as { material?: ApiMaterial };
      if (state?.material?.id) {
        this.material.set(state.material);
        this.loading.set(false);
        return;
      }
    }
    {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      this.productService.getMaterialById(id).subscribe({
        next: mat => {
          if (mat) {
            this.material.set(mat);
          } else {
            this.notFound.set(true);
          }
          this.loading.set(false);
        },
        error: () => {
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
    }
  }

  goBack(): void { if (typeof history !== 'undefined') history.back(); }
  increaseQty(): void { this.qty.update(q => q + 1); }
  decreaseQty(): void { this.qty.update(q => Math.max(1, q - 1)); }

  onAddToCart(): void {
    const m = this.material();
    if (!m) return;
    this.cart.addMaterial(m, this.qty());
    this.addedFeedback.set(true);
    setTimeout(() => this.addedFeedback.set(false), 1500);
  }

  onQuote(): void {
    const m = this.material();
    if (!m) return;
    const items: unknown[] = JSON.parse(localStorage.getItem('quoteItems') || '[]');
    const exists = (items as { id: number }[]).find(i => i.id === m.id);
    if (!exists) {
      items.push({
        id: m.id, name: m.name, product_code: m.product_code,
        image: m.image, price: m.price ?? 0, qty: this.qty(), industry: m.industry,
      });
      localStorage.setItem('quoteItems', JSON.stringify(items));
    }
    this.router.navigate(['/quote']);
  }

  onRequestMail(): void {
    const m = this.material();
    if (!m) return;
    this.cart.addMaterial(m, this.qty());
    this.router.navigate(['/cart']);
  }
}
