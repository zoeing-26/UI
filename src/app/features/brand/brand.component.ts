import {
  Component, ChangeDetectionStrategy, inject, signal, computed, OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { GeoLocationService, isMaterialBlocked } from '../../core/services/geo-location.service';
import { ApiBrand, ApiMaterial } from '../../models/product.model';
import { MaterialCardComponent } from '../../shared/components/material-card/material-card.component';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';

@Component({
  selector: 'app-brand',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule, MaterialCardComponent, LayoutWrapperComponent],
  template: `
  <app-layout-wrapper layoutType="full">
    <div class="relative min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)]">
      <main class="shell py-6 lg:py-9">
        @if (!selectedBrand()) {
          <div class="space-y-7">
            <header class="overflow-hidden rounded-2xl bg-zoeing-primary p-6 text-white shadow-[var(--shadow-lg)] sm:p-9 lg:p-11 dark:bg-zoeing-primary-dark">
              <div class="max-w-3xl space-y-4">
                <span class="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/85">
                  <span class="h-1.5 w-1.5 rounded-full bg-zoeing-accent"></span>
                  Manufacturer catalogue
                </span>
                <h1 class="font-display text-[clamp(2rem,3.6vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.035em]">
                  Trusted industrial manufacturers
                </h1>
                <p class="max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                  Manufacturing partners across pneumatic, motion control, electrical, tooling and precision assembly categories.
                </p>
              </div>
            </header>

            <div class="grid gap-3 sm:grid-cols-3">
              <div class="panel panel-pad">
                <p class="stat-label">Manufacturers</p>
                <p class="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">{{ brands().length }}</p>
              </div>
              <div class="panel panel-pad">
                <p class="stat-label">Product lines</p>
                <p class="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">{{ totalProductCount() }}</p>
              </div>
              <div class="panel panel-pad">
                <p class="stat-label">In stock</p>
                <p class="mt-1 font-display text-2xl font-bold text-zoeing-accent-dark dark:text-zoeing-accent-light">{{ totalInStockCount() }}</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                (click)="activeLetter.set('All')"
                class="flex h-9 min-w-[2.75rem] items-center justify-center rounded-full border px-3 text-sm font-bold transition-colors"
                [class]="activeLetter() === 'All'
                  ? 'border-zoeing-accent bg-zoeing-accent text-white'
                  : 'border-[var(--border)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-zoeing-primary/40 hover:text-zoeing-primary'"
              >
                All
              </button>

              @for (letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); track letter) {
                <button
                  type="button"
                  (click)="activeLetter.set(letter)"
                  class="flex h-9 min-w-[2.25rem] items-center justify-center rounded-full border px-2 text-[13px] font-medium transition-colors"
                  [class]="activeLetter() === letter
                    ? 'border-zoeing-accent bg-zoeing-accent text-white'
                    : 'border-[var(--border)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-zoeing-primary/40 hover:text-zoeing-primary'"
                >
                  {{ letter }}
                </button>
              }
            </div>

            @if (loading()) {
              <div class="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-3 lg:grid-cols-4">
                @for (i of [1,2,3,4,5,6,7,8]; track i) {
                  <div class="h-28 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface-3)]"></div>
                }
              </div>
            } @else if (error()) {
              <div class="notice notice-error items-center justify-center p-6 text-center" role="alert">
                <span class="material-icons text-2xl">wifi_off</span>
                <p class="font-medium">{{ error() }}</p>
              </div>
            } @else {
              @if (groupedBrands().length === 0) {
                <div class="empty-state">
                  <span class="material-icons text-5xl text-[var(--text-faint)]">search_off</span>
                  <p class="text-lg font-semibold text-[var(--text-primary)]">No manufacturers for "{{ activeLetter() }}"</p>
                  <button (click)="activeLetter.set('All')" class="mt-2 text-sm font-semibold text-zoeing-primary hover:underline dark:text-zoeing-accent-light">Show all</button>
                </div>
              } @else {
                @for (group of groupedBrands(); track group.letter) {
                  <div class="pt-4">
                    <div class="mb-3 flex items-center gap-3">
                      <span class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-zoeing-primary text-base font-bold text-white">{{ group.letter }}</span>
                      <div class="h-px flex-1 bg-[var(--border)]"></div>
                      <span class="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">{{ group.brands.length }} brands</span>
                    </div>

                    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      @for (brand of group.brands; track brand.id) {
                        <button
                          type="button"
                          (click)="openBrand(brand)"
                          class="group w-full rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--surface-card)] p-4 text-left shadow-[var(--shadow-sm)] transition duration-200 hover:-translate-y-0.5 hover:border-zoeing-steel/50 hover:shadow-[var(--shadow-md)]"
                        >
                          <div class="mb-3 flex items-center justify-between gap-2">
                            <span class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--surface-3)] text-[11px] font-bold text-zoeing-primary dark:text-zoeing-accent-light">
                              {{ brand.name.charAt(0).toUpperCase() }}
                            </span>
                            <span class="material-icons text-[16px] text-[var(--text-faint)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-zoeing-accent">arrow_forward</span>
                          </div>
                          <p class="truncate font-display text-lg font-bold leading-tight text-[var(--text-primary)]">
                            {{ brand.name }}
                          </p>
                          <p class="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                            <span class="material-icons text-[14px] text-zoeing-accent">inventory_2</span>
                            {{ brand.materials.length }} products
                          </p>
                        </button>
                      }
                    </div>
                  </div>
                }
              }
            }
          </div>
        } @else {
          <div class="space-y-8">
            <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div class="space-y-4">
                <button (click)="goToBrandList()"
                  class="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)] transition-colors hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">
                  <span class="material-icons text-[16px]">arrow_back</span> All manufacturers
                </button>
                <h1 class="page-title">
                  {{ selectedBrand()?.name }}
                </h1>
              </div>

              <div class="relative w-full md:w-80">
                <span class="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-faint)]">search</span>
                <input
                  type="text"
                  [(ngModel)]="searchQuery"
                  placeholder="Search this catalogue…"
                  class="field pl-10"
                />
              </div>
            </div>

            <div class="grid grid-cols-3 gap-3 rounded-xl bg-zoeing-primary p-4 text-white sm:p-5 dark:bg-zoeing-primary-dark">
              <div class="text-center">
                <p class="font-display text-2xl font-bold">{{ selectedBrand()?.materials?.length ?? 0 }}</p>
                <p class="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white/65">Total</p>
              </div>
              <div class="text-center">
                <p class="font-display text-2xl font-bold text-zoeing-accent-light">{{ inStockCount() }}</p>
                <p class="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white/65">In stock</p>
              </div>
              <div class="text-center">
                <p class="font-display text-2xl font-bold">{{ filteredMaterials().length }}</p>
                <p class="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white/65">Showing</p>
              </div>
            </div>

            @if (filteredMaterials().length > 0) {
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                @for (mat of filteredMaterials(); track mat.id) {
                  <app-material-card [mat]="mat" />
                }
              </div>
            } @else {
              <div class="empty-state">
                <span class="material-icons text-5xl text-[var(--text-faint)]">search_off</span>
                <p class="text-lg font-semibold text-[var(--text-primary)]">No products match "{{ searchQuery }}"</p>
                <button (click)="searchQuery = ''" class="mt-2 text-sm font-semibold text-zoeing-primary hover:underline dark:text-zoeing-accent-light">Clear search</button>
              </div>
            }
          </div>
        }
      </main>
    </div>
  </app-layout-wrapper>
  `,
})
export class BrandComponent implements OnInit {
  private productService = inject(ProductService);
  private geo            = inject(GeoLocationService);
  private router         = inject(Router);
  private route          = inject(ActivatedRoute);

  brands       = signal<ApiBrand[]>([]);
  loading      = signal(true);
  error        = signal('');
  activeLetter = signal('All');
  selectedBrand = signal<ApiBrand | null>(null);
  searchQuery   = '';

  readonly letters = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

  readonly groupedBrands = computed(() => {
    const filtered = this.activeLetter() === 'All'
      ? this.brands()
      : this.brands().filter(b =>
          b.name.charAt(0).toUpperCase() === this.activeLetter()
        );

    const map = new Map<string, ApiBrand[]>();
    [...filtered]
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(brand => {
        const letter = /[A-Z]/i.test(brand.name.charAt(0))
        ? brand.name.charAt(0).toUpperCase()
        : '#';
        if (!map.has(letter)) map.set(letter, []);
        map.get(letter)!.push(brand);
      });

    return Array.from(map.entries()).map(([letter, brands]) => ({ letter, brands }));
  });

  readonly filteredMaterials = computed((): ApiMaterial[] => {
    const brand = this.selectedBrand();
    if (!brand) return [];
    // Region blocking: hide materials not sellable in the visitor's country.
    const country = this.geo.country();
    const visible = country
      ? brand.materials.filter(m => !isMaterialBlocked(m, country, this.geo.blockedIds()))
      : brand.materials;
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return visible;
    return visible.filter(m =>
      (m.name ?? m.product_code).toLowerCase().includes(q) ||
      m.product_code.toLowerCase().includes(q) ||
      (m.description?.toLowerCase().includes(q) ?? false)
    );
  });

  readonly totalProductCount = computed(() =>
    this.brands().reduce((sum, brand) => sum + (brand.materials?.length ?? 0), 0)
  );

  readonly totalInStockCount = computed(() =>
    this.brands().reduce((sum, brand) => sum + (brand.materials?.filter(m => (m.count ?? 0) > 0).length ?? 0), 0)
  );

  readonly inStockCount = computed(() =>
    (this.selectedBrand()?.materials ?? []).filter(m => (m.count ?? 0) > 0).length
  );

  // Brand Stats object for cleaner template
  readonly brandStats = computed(() => {
    const brand = this.selectedBrand();
    if (!brand) return null;
    return {
      total: brand.materials.length,
      inStock: this.inStockCount(),
      showing: this.filteredMaterials().length
    };
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('slug');
      if (idParam && this.brands().length) {
        this.selectById(Number(idParam));
      } else if (!idParam) {
        this.selectedBrand.set(null);
      }
    });

    this.productService.getBrands().subscribe({
      next: brands => {
        this.brands.set(brands);
        this.loading.set(false);
        const idParam = this.route.snapshot.paramMap.get('slug');
        if (idParam) this.selectById(Number(idParam));
      },
      error: () => {
        this.error.set('Could not load manufacturers. Please try again.');
        this.loading.set(false);
      },
    });
  }

  openBrand(brand: ApiBrand): void {
    this.searchQuery = '';
    this.selectedBrand.set(brand);
    this.router.navigate(['/manufacturers', brand.id]);
  }

  goToBrandList(): void {
    this.searchQuery = '';
    this.selectedBrand.set(null);
    this.router.navigate(['/manufacturers']);
  }

  private selectById(id: number): void {
    const brand = this.brands().find(b => b.id === id) ?? null;
    this.selectedBrand.set(brand);
  }
}
