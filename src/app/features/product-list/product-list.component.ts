import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { GeoLocationService, isMaterialBlocked } from '../../core/services/geo-location.service';
import { Product, ProductFilter, ApiMaterial } from '../../models/product.model';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { MaterialCardComponent } from '../../shared/components/material-card/material-card.component';
import { LanguageService } from '../../core/services/language.service';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ProductCardComponent, MaterialCardComponent, LayoutWrapperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <app-layout-wrapper layoutType="full">
    <div class="flex min-h-screen flex-col bg-[var(--surface-base)]">

      <!-- PAGE HEADER -->
      <header class="border-b border-[var(--border)] bg-[var(--surface-card)]">
        <div class="shell flex flex-col gap-4 py-6 md:flex-row md:items-end md:justify-between">

          <div>
            <!-- Breadcrumb -->
            <nav class="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]" aria-label="Breadcrumb">
              <a routerLink="/inventory" class="transition-colors hover:text-zoeing-primary">Products</a>
              @if (filter().category) {
                <span class="material-icons text-[12px]">chevron_right</span>
                <span>{{ filter().category }}</span>
              }
              @if (filter().subCategory) {
                <span class="material-icons text-[12px]">chevron_right</span>
                <span class="text-[var(--text-secondary)]">{{ filter().subCategory }}</span>
              }
            </nav>
            <h1 class="page-title">{{ heading() }}</h1>
            <p class="page-lead">
              {{ materialsMode() ? materials().length : products().length }} components matched. Open a card for specifications, stock and pricing.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span class="chip chip-accent">
              <span class="material-icons text-[13px]">verified</span>
              Industrial grade
            </span>
            <a routerLink="/inventory" class="chip transition-colors hover:border-zoeing-primary hover:text-zoeing-primary">
              <span class="material-icons text-[13px]">tune</span>
              Refine filters
            </a>
          </div>
        </div>
      </header>

      <!-- GALLERY -->
      <main class="shell flex-1 py-6 lg:py-8">
        <div>

          @if (loading()) {
            <div class="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              @for (_ of skeletons; track $index) {
                <div class="h-64 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface-3)]"></div>
              }
            </div>
          } @else {

            <!-- Materials Gallery (High Density) -->
            @if (materialsMode()) {
              @if (materials().length === 0) {
                <div class="empty-state">
                  <span class="material-icons text-5xl text-[var(--text-faint)]">inventory_2</span>
                  <p class="text-lg font-semibold text-[var(--text-primary)]">No materials found</p>
                  <p class="text-sm">Nothing matches <strong class="text-[var(--text-primary)]">{{ filter().subCategory }}</strong> in this catalogue.</p>
                  <a routerLink="/inventory" class="btn-primary mt-4">Browse all inventory</a>
                </div>
              } @else {
                <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  @for (item of materials(); track item.id) {
                    <app-material-card [mat]="item" />
                  }
                </div>
              }

            <!-- Products Gallery (Catalog Mode) -->
            } @else {
              @if (products().length === 0) {
                <div class="empty-state">
                  <span class="material-icons text-5xl text-[var(--text-faint)]">search_off</span>
                  <p class="text-lg font-semibold text-[var(--text-primary)]">No products found</p>
                  <p class="text-sm">Change the filters or return to the full inventory.</p>
                  <a routerLink="/inventory" class="btn-primary mt-4">Return to inventory</a>
                </div>
              } @else {
                <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                  @for (item of products(); track item.id) {
                    <app-product-card [product]="item" />
                  }
                </div>
              }
            }
          }
        </div>
      </main>
    </div>
  </app-layout-wrapper>
  `,
})
export class ProductListComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private geo = inject(GeoLocationService);
  protected lang = inject(LanguageService);

  products = signal<Product[]>([]);
  materials = signal<ApiMaterial[]>([]);
  loading = signal(true);
  materialsMode = signal(false);
  filter = signal<ProductFilter>({});

  readonly skeletons = Array(8);

  readonly productCount = computed(() => {
    const count = this.materialsMode() ? this.materials().length : this.products().length;
    return `${count} Components Identified`;
  });

  readonly heading = computed(() => {
    const { subCategory, category, brand } = this.filter();
    if (subCategory) return subCategory;
    if (category) return `${category} Products`;
    if (brand) return `${brand} Products`;
    return 'All Products';
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const filter: ProductFilter = {};
      const category = params.get('category');
      const subCategory = params.get('subCategory');
      const brand = params.get('brand');
      const query = params.get('q');

      if (category) filter.category = category;
      if (subCategory) filter.subCategory = subCategory;
      if (brand) filter.brand = brand;
      if (query) filter.q = query;

      this.filter.set(filter);
      this.loadMaterials(filter);
    });
  }

  private loadMaterials(filter: ProductFilter): void {
    this.loading.set(true);
    this.materialsMode.set(true);
    this.productService.getAllMaterials().subscribe({
      next: items => {
        // Region blocking: hide materials not sellable in the visitor's country.
        const country = this.geo.country();
        let list = country
          ? items.filter(m => !isMaterialBlocked(m, country, this.geo.blockedIds()))
          : items;
        if (filter.category) list = list.filter(m => (m.category ?? 'Other') === filter.category);
        if (filter.subCategory) list = list.filter(m => (m.sub_category ?? 'General') === filter.subCategory);
        if (filter.brand) list = list.filter(m => (m.brand ?? '') === filter.brand);
        if (filter.q) {
          const q = filter.q.toLowerCase().trim();
          list = list.filter(m =>
            (m.name ?? m.product_code).toLowerCase().includes(q) ||
            m.product_code.toLowerCase().includes(q) ||
            (m.description?.toLowerCase().includes(q) ?? false) ||
            (m.brand?.toLowerCase().includes(q) ?? false)
          );
        }
        this.materials.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.materials.set([]);
        this.loading.set(false);
      },
    });
  }
}
