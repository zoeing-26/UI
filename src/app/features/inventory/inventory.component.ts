import {
  Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy, HostListener, afterNextRender,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { GeoLocationService, isMaterialBlocked } from '../../core/services/geo-location.service';
import { ApiMaterial } from '../../models/product.model';
import { MaterialCardComponent } from '../../shared/components/material-card/material-card.component';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';

@Component({
  selector: 'app-inventory',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule, MaterialCardComponent, LayoutWrapperComponent],
  template: `
  <app-layout-wrapper layoutType="full">
    <div class="flex min-h-screen overflow-hidden bg-[var(--surface-base)]">

      <aside
        [class]="sidebarOpen()
          ? 'translate-x-0 w-72'
          : '-translate-x-full lg:translate-x-0 lg:w-72'"
        class="fixed lg:sticky top-0 left-0 z-40 h-screen transition-transform duration-300 ease-in-out
               bg-[var(--surface-card)] border-r border-[var(--border)]
               flex flex-col overflow-x-clip">

        <div class="border-b border-[var(--border)] p-4">
          <p class="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">
            Filters
          </p>

          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 material-icons text-[var(--text-faint)] text-sm">search</span>
            <input
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              placeholder="Search components…"
              class="field pl-10"
            />
          </div>
        </div>

        <nav class="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <p class="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">
              Categories
            </p>
            <div class="space-y-1.5">
              @for (cat of categories(); track cat) {
                <button
                  (click)="activeCategory.set(cat)"
                  class="w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors"
                  [class]="activeCategory() === cat
                    ? 'bg-zoeing-primary text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-3)]'"
                >
                  {{ cat }}
                </button>
              }
            </div>
          </div>

          <!-- Sub-categories (Conditional) -->
          @if (activeCategory() !== 'All' && subCategories().length > 1) {
            <div class="animate-fade-in">
              <p class="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                Sub-groups
              </p>
              <div class="space-y-1">
                @for (sub of subCategories(); track sub) {
                  <button
                    (click)="activeSubCategory.set(sub)"
                    class="w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors"
                    [class]="activeSubCategory() === sub
                      ? 'bg-zoeing-accent/10 font-semibold text-zoeing-accent-dark dark:text-zoeing-accent-light'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-3)]'"
                  >
                    {{ sub }}
                  </button>
                }
              </div>
            </div>
          }
        </nav>

        <!-- Sidebar Footer -->
        <div class="border-t border-[var(--border)] p-3">
          <button
            (click)="clearFilters()"
            class="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-3)] hover:text-zoeing-primary"
          >
            <span class="material-icons text-sm">filter_alt_off</span>
            Reset Filters
          </button>
        </div>
      </aside>

      <!-- Main Viewport -->
      <main class="relative flex h-screen flex-1 flex-col overflow-hidden bg-[var(--surface-base)]">

        @if (isMobile()) {
          <button
            (click)="toggleSidebar()"
            class="absolute top-4 left-4 z-50 rounded-xl border border-[var(--border)] bg-[var(--surface-card)] p-2.5 shadow-lg"
            type="button"
            aria-label="Toggle sidebar"
          >
            <span class="material-icons text-[var(--text-secondary)]">{{ sidebarOpen() ? 'close' : 'menu' }}</span>
          </button>
        }

        <!-- Technical Header -->
        <header class="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface-card)] px-4 py-4 backdrop-blur sm:px-6">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div class="pl-12 lg:pl-0">
              <p class="page-eyebrow mb-1.5">
                <span class="h-1.5 w-1.5 rounded-full bg-zoeing-accent"></span>
                Catalogue
              </p>
              <h1 class="page-title">Product inventory</h1>
              <p class="mt-1 text-[13px] text-[var(--text-muted)]">
                Filter by category, sub-group or keyword to find the right component.
              </p>
            </div>

            <div class="flex gap-2 sm:gap-3">
              <div class="stat">
                <span class="stat-label">Total</span>
                <span class="stat-value">{{ materials().length }}</span>
              </div>
              <div class="stat is-success">
                <span class="stat-label">In stock</span>
                <span class="stat-value">{{ inStockCount() }}</span>
              </div>
              <div class="stat is-accent">
                <span class="stat-label">Showing</span>
                <span class="stat-value">{{ filtered().length }}</span>
              </div>
            </div>
          </div>
        </header>

        <!-- Fluid Content Area -->
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">

          <!-- Loading skeleton -->
          @if (loading()) {
            <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              @for (i of [1,2,3,4,5,6,7,8,9,10]; track i) {
                <div class="h-64 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface-3)]"></div>
              }
            </div>
          }

          <!-- Error -->
          @if (error()) {
            <div class="notice notice-error items-center justify-center p-6 text-center" role="alert">
              <span class="material-icons text-2xl">wifi_off</span>
              <p class="font-medium">{{ error() }}</p>
            </div>
          }

          @if (!loading() && !error()) {
            @if (filtered().length > 0) {
              <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                @for (mat of filtered(); track mat.id) {
                  <app-material-card [mat]="mat" />
                }
              </div>
            } @else {
              <div class="empty-state mx-auto max-w-sm">
                <div class="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-3)]">
                  <span class="material-icons text-3xl text-[var(--text-faint)]">search_off</span>
                </div>
                <h3 class="text-lg font-bold text-[var(--text-primary)]">No products found</h3>
                <p class="text-sm">
                  {{ searchQuery() ? 'No results for "' + searchQuery() + '"' : 'No products match the selected filters.' }}
                </p>
                <div class="mt-4 flex w-full flex-col gap-2 sm:flex-row">
                  <button
                    class="flex flex-1 items-center justify-center gap-2 rounded-lg bg-zoeing-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zoeing-accent-dark"
                    (click)="requestQuote()"
                  >
                    <span class="material-icons text-base">description</span>
                    Request for Quote
                  </button>
                  <button
                    class="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)]"
                    (click)="clearFilters()"
                  >
                    <span class="material-icons text-base">filter_alt_off</span>
                    Clear Filters
                  </button>
                </div>
              </div>
            }
          }
        </div>
      </main>
    </div>
  </app-layout-wrapper>
  `,
})
export class InventoryComponent implements OnInit, OnDestroy {
  private routeSub?: Subscription;
  private productService = inject(ProductService);
  private geo            = inject(GeoLocationService);
  private route          = inject(ActivatedRoute);
  private router         = inject(Router);

  private pendingCategory = 'All';
  private pendingSubCategory = 'All';

  materials         = signal<ApiMaterial[]>([]);
  loading           = signal(true);
  error             = signal('');
  activeCategory    = signal('All');
  activeSubCategory = signal('All');
  searchQuery       = signal('');
  sidebarOpen       = signal(false);
  isMobile          = signal(false);

  readonly categories = computed(() => {
    const cats = [...new Set(this.materials().map(m => m.category ?? 'Other'))].sort();
    return ['All', ...cats];
  });

  readonly subCategories = computed(() => {
    const cat = this.activeCategory();
    const items = cat === 'All'
      ? this.materials()
      : this.materials().filter(m => (m.category ?? 'Other') === cat);
    const subs = [...new Set(items.map(m => m.sub_category ?? 'General'))].sort();
    return ['All', ...subs];
  });

  readonly filtered = computed((): ApiMaterial[] => {
    let items = this.materials();
    const cat = this.activeCategory();
    const sub = this.activeSubCategory();
    const q   = this.searchQuery().toLowerCase().trim();

    // Region blocking: hide materials not sellable in the visitor's country.
    const country = this.geo.country();
    if (country) items = items.filter(m => !isMaterialBlocked(m, country, this.geo.blockedIds()));

    if (cat !== 'All') items = items.filter(m => (m.category ?? 'Other') === cat);
    if (sub !== 'All') items = items.filter(m => (m.sub_category ?? 'General') === sub);
    if (q) {
      items = items.filter(m =>
        (m.name ?? m.product_code).toLowerCase().includes(q) ||
        m.product_code.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false) ||
        (m.brand?.toLowerCase().includes(q) ?? false)
      );
    }
    return items;
  });

  readonly inStockCount = computed(() =>
    this.materials().filter(m => (m.count ?? 0) > 0).length
  );

  @HostListener('window:resize')
  onResize(): void {
    this.updateMobileState();
  }

  private updateMobileState(): void {
    // SSR guard: window is undefined during server rendering
    if (typeof window === 'undefined') return;
    this.isMobile.set(window.innerWidth < 768);
    if (this.isMobile()) {
      this.sidebarOpen.set(false);
    }
  }

  constructor() {
    // Browser-only: re-evaluate mobile layout after hydration
    afterNextRender(() => this.updateMobileState());
  }

  ngOnInit(): void {
    this.updateMobileState();

    this.routeSub = this.route.queryParamMap.subscribe(params => {
      this.searchQuery.set(params.get('q') ?? '');
      this.pendingCategory = params.get('category') ?? 'All';
      this.pendingSubCategory = params.get('subCategory') ?? 'All';
      this.applyRouteFilters();
    });

    this.productService.getAllMaterials().subscribe({
      next: mats => {
        this.materials.set(mats);
        this.loading.set(false);
        this.applyRouteFilters();
      },
      error: ()   => { this.error.set('Could not load inventory. Please try again.'); this.loading.set(false); },
    });
  }

  ngOnDestroy(): void { this.routeSub?.unsubscribe(); }

  private applyRouteFilters(): void {
    const availableCategories = this.categories();
    const validCategory = this.pendingCategory && availableCategories.includes(this.pendingCategory)
      ? this.pendingCategory
      : 'All';

    this.activeCategory.set(validCategory);

    if (validCategory !== 'All') {
      const availableSubCategories = this.subCategories();
      const validSubCategory = this.pendingSubCategory && availableSubCategories.includes(this.pendingSubCategory)
        ? this.pendingSubCategory
        : 'All';

      this.activeSubCategory.set(validSubCategory);
    } else {
      this.activeSubCategory.set('All');
    }
  }

  clearFilters(): void {
    this.activeCategory.set('All');
    this.activeSubCategory.set('All');
    this.router.navigate(['/inventory']);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }

  requestQuote(): void {
    const q = this.searchQuery();
    if (q) localStorage.setItem('quoteSearch', q);
    this.router.navigate(['/quote']);
  }
}
