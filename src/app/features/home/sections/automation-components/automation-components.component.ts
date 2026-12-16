import {
  Component, ChangeDetectionStrategy, inject, signal, computed, OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { LanguageService } from '../../../../core/services/language.service';
import { ProductService } from '../../../../core/services/product.service';
import { CartService } from '../../../../core/services/cart.service';
import { ApiCategory, ApiMaterial } from '../../../../models/product.model';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency.pipe';

/** Cards are ~160px + 12px gap = ~172px each. Promo card ~176px + 16px gap.
 *  On a 1280px screen the product area is ~1088px → fits ~6 cards.
 *  If a category has more than 6 products we enable marquee. */
const MARQUEE_THRESHOLD = 6;

interface CategoryRow {
  name: string;
  icon: string;
  bg: string;
  textClass: string;
  tagline: string;
  materials: ApiMaterial[];
  marquee: boolean;
  dur: string;
}

@Component({
  selector: 'app-automation-components',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  styles: [`
    @keyframes marquee-scroll {
      0%   { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    .marquee-track {
      animation: marquee-scroll var(--dur, 40s) linear infinite;
      will-change: transform;
    }
    .marquee-wrap:hover .marquee-track {
      animation-play-state: paused;
    }
    .scroll-row {
      overflow-x: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
    }
    .scroll-row::-webkit-scrollbar { display: none; }
  `],
  template: `
  <section class="my-8">
    <div class="flex items-center justify-between mb-5">
      <h2 class="section-title mb-0">{{ sectionTitle() }}</h2>
      <a routerLink="/inventory"
         [queryParams]="{ category: sectionTitle() }"
         class="flex items-center gap-1 text-xs font-semibold text-zoeing-primary hover:underline dark:text-zoeing-accent-light">
        View All <span class="material-icons text-sm">arrow_forward</span>
      </a>
    </div>

    @if (loading()) {
      <div class="space-y-6">
        @for (i of skeletons; track i) {
          <div class="flex gap-4">
            <div class="w-44 shrink-0 h-52 rounded-xl bg-[var(--surface-3)] animate-pulse"></div>
            <div class="flex-1 flex gap-3 overflow-hidden">
              @for (j of cardSkeletons; track j) {
                <div class="shrink-0 w-40 h-52 rounded-lg bg-[var(--surface-2)] animate-pulse"></div>
              }
            </div>
          </div>
        }
      </div>

    } @else if (rows().length === 0) {
      <div class="flex items-center justify-center h-40 text-sm text-[var(--text-faint)]">No categories available</div>

    } @else {
      <div class="space-y-6">

        @for (row of visibleRows(); track row.name) {
            <div class="flex gap-4 items-stretch">

            <!-- ── Left promo card ── -->
            <div class="hidden sm:flex w-44 shrink-0 rounded-xl overflow-hidden flex-col"
                 [style.background]="row.bg">
              <div class="p-4 flex flex-col gap-2 flex-1">
                <div class="w-10 h-10 rounded-lg bg-black/15 flex items-center justify-center">
                  <span class="material-icons text-xl" [class]="row.textClass">{{ row.icon }}</span>
                </div>
                <span class="font-display font-black text-sm leading-tight uppercase"
                      [class]="row.textClass">{{ row.name }}</span>
                <span class="text-[10px] font-medium opacity-80 leading-snug"
                      [class]="row.textClass">{{ row.tagline }}</span>
                <div class="mt-auto">
                  <div class="text-[10px] font-semibold opacity-70 mb-2" [class]="row.textClass">
                    {{ row.materials.length }} Products
                  </div>
                  <a routerLink="/inventory"
                     class="block text-center text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                     [class]="row.textClass === 'text-zoeing-primary-dark'
                       ? 'bg-zoeing-primary-dark text-white hover:bg-zoeing-primary'
                       : 'bg-white/20 text-white hover:bg-white/30'">
                    View More
                  </a>
                </div>
              </div>
            </div>

            <!-- ── Right: product row ── -->
            <div class="flex-1 min-w-0">

              @if (row.marquee) {
                <!-- Overflow → infinite marquee (items duplicated for seamless loop) -->
                <div class="marquee-wrap overflow-hidden">
                  <div class="marquee-track flex gap-3 py-0.5" [style.--dur]="row.dur">
                    @for (item of row.materials; track item.id) {
                      <ng-container *ngTemplateOutlet="card; context: { $implicit: item }"></ng-container>
                    }
                    @for (item of row.materials; track 'dup' + item.id) {
                      <ng-container *ngTemplateOutlet="card; context: { $implicit: item }"></ng-container>
                    }
                  </div>
                </div>
              } @else {
                <!-- Fits on screen → static row -->
                <div class="scroll-row flex gap-3 py-0.5">
                  @for (item of row.materials; track item.id) {
                    <ng-container *ngTemplateOutlet="card; context: { $implicit: item }"></ng-container>
                  }
                </div>
              }

            </div>
          </div>
        }

        <!-- ── Load More / Show Less ── -->
        @if (rows().length > initialCount) {
          <div class="flex items-center gap-4 pt-2">
            <div class="flex-1 h-px bg-[var(--surface-3)]"></div>
            @if (!allVisible()) {
              <button
                class="flex items-center gap-2 rounded-full border-2 border-zoeing-primary px-6 py-2.5 text-sm font-semibold text-zoeing-primary transition-all hover:bg-zoeing-primary hover:text-white dark:border-zoeing-accent-light dark:text-zoeing-accent-light dark:hover:bg-zoeing-accent-light dark:hover:text-zoeing-primary-dark"
                (click)="loadMore()"
              >
                <span class="material-icons text-base">expand_more</span>
                Load More
                <span class="bg-zoeing-primary/10 dark:bg-zoeing-accent/20 text-[11px] font-bold px-2 py-0.5 rounded-full">
                  {{ rows().length - visibleCount() }} more
                </span>
              </button>
            } @else {
              <button
                class="flex items-center gap-2 rounded-full border border-[var(--border)] px-6 py-2.5 text-sm font-semibold text-[var(--text-muted)] transition-all hover:bg-[var(--surface-3)]"
                (click)="showLess()"
              >
                <span class="material-icons text-base">expand_less</span>
                Show Less
              </button>
            }
            <div class="flex-1 h-px bg-[var(--surface-3)]"></div>
          </div>
        }

      </div>
    }
  </section>

  <!-- ── Mini product card template ── -->
  <ng-template #card let-item>
    <div class="flex w-40 shrink-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-card)] transition-all hover:border-zoeing-steel/50 hover:shadow-md"
         (click)="goToDetail(item)">

      <div class="h-20 bg-[var(--surface-2)] flex items-center justify-center overflow-hidden shrink-0">
        @if (item.image) {
          <img [src]="item.image" [alt]="item.name" class="h-full w-full object-contain p-2" loading="lazy" />
        } @else {
          <span class="material-icons text-3xl text-[var(--text-faint)]">precision_manufacturing</span>
        }
      </div>

      <div class="flex flex-col flex-1 p-2.5 gap-1">
        <p class="text-[9px] font-mono text-[var(--text-faint)] truncate">{{ item.product_code }}</p>
        <p class="text-[11px] font-semibold text-[var(--text-primary)] leading-snug line-clamp-2 flex-1">
          {{ item.name || item.product_code }}
        </p>

        <div class="flex items-center justify-between mt-1">
          @if (item.price) {
            <span class="text-xs font-bold text-zoeing-secondary dark:text-zoeing-secondary-light">
              {{ item.price | inrCurrency }}
            </span>
          } @else {
            <span class="text-[10px] italic text-[var(--text-faint)]">POA</span>
          }
          <span class="w-1.5 h-1.5 rounded-full shrink-0"
                [class]="(item.count ?? 0) > 0 ? 'bg-zoeing-success' : 'bg-[var(--text-faint)]'">
          </span>
        </div>

        <div class="mt-1.5" (click)="$event.stopPropagation()">
          @if ((item.count ?? 0) > 0) {
            <button
              class="w-full py-1.5 rounded text-[11px] font-semibold transition-colors flex items-center justify-center gap-1"
              [class]="isAdded(item.id)
                ? 'bg-zoeing-success text-white'
                : 'bg-zoeing-primary hover:bg-zoeing-primary-light text-white'"
              (click)="addToCart(item)"
            >
              <span class="material-icons text-[13px]">{{ isAdded(item.id) ? 'check' : 'add_shopping_cart' }}</span>
              {{ isAdded(item.id) ? 'Added!' : 'Add to Cart' }}
            </button>
          } @else {
            <button
              class="w-full py-1.5 rounded text-[11px] font-semibold bg-zoeing-primary hover:bg-zoeing-primary-light text-white transition-colors flex items-center justify-center gap-1"
              (click)="requestByMail(item)"
            >
              <span class="material-icons text-[13px]">add_shopping_cart</span>
              Request
            </button>
          }
        </div>
      </div>
    </div>
  </ng-template>
  `,
})
export class AutomationComponentsComponent implements OnInit {
  protected lang = inject(LanguageService);
  private productService = inject(ProductService);
  private cart   = inject(CartService);
  private router = inject(Router);

  private rawCategories = signal<ApiCategory[]>([]);
  loading  = signal(true);
  addedIds = signal<Set<number>>(new Set());

  readonly initialCount = 2;
  visibleCount = signal(this.initialCount);

  readonly skeletons    = Array(2);
  readonly cardSkeletons = Array(5);

  private readonly categoryIconMap: [string, string][] = [
    ['automation',  'precision_manufacturing'],
    ['motion',      'rotate_right'],
    ['wiring',      'cable'],
    ['wire',        'cable'],
    ['fastener',    'construction'],
    ['screw',       'build'],
    ['electrical',  'electric_bolt'],
    ['cutting',     'content_cut'],
    ['tool',        'handyman'],
    ['safety',      'health_and_safety'],
    ['lab',         'science'],
    ['clean',       'clean_hands'],
    ['pneumatic',   'air'],
    ['hydraulic',   'water_drop'],
    ['conveyor',    'conveyor_belt'],
    ['sensor',      'sensors'],
    ['bearing',     'settings'],
    ['press',       'compress'],
    ['plastic',     'format_shapes'],
  ];

  private readonly promoThemes: { bg: string; textClass: string }[] = [
    { bg: 'linear-gradient(160deg, var(--zoeing-secondary-light), var(--zoeing-secondary))', textClass: 'text-zoeing-primary-dark' },
    { bg: 'linear-gradient(160deg, var(--zoeing-navy-light), var(--zoeing-navy-dark))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-steel), var(--zoeing-navy-dark))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-success), var(--zoeing-navy-dark))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-danger), var(--zoeing-navy-dark))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-navy-light), var(--zoeing-navy))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-secondary), var(--zoeing-secondary-dark))', textClass: 'text-white' },
    { bg: 'linear-gradient(160deg, var(--zoeing-navy), var(--zoeing-navy-dark))', textClass: 'text-white' },
  ];

  private readonly taglines: [string, string][] = [
    ['automation', 'Factory Automation Components'],
    ['motion',     'Precision Motion Control'],
    ['wiring',     'Wiring & Cable Solutions'],
    ['wire',       'Wiring & Cable Solutions'],
    ['fastener',   'Fasteners & Fixings'],
    ['screw',      'Screws & Bolts'],
    ['electrical', 'Electrical Components'],
    ['cutting',    'Cutting Tools & Blades'],
    ['tool',       'Hand & Power Tools'],
    ['safety',     'Safety & Protection'],
    ['lab',        'Lab & Clean Room'],
    ['clean',      'Lab & Clean Room'],
    ['pneumatic',  'Pneumatic Systems'],
    ['hydraulic',  'Hydraulic Solutions'],
    ['conveyor',   'Conveyor Systems'],
    ['sensor',     'Sensors & Detection'],
    ['bearing',    'Bearings & Bushings'],
  ];

  readonly rows = computed((): CategoryRow[] =>
    this.rawCategories()
      .map((cat, idx) => {
        const materials = cat.sub_category.flatMap(s => s.materials);
        if (materials.length === 0) return null;
        const marquee = materials.length > MARQUEE_THRESHOLD;
        const theme   = this.promoThemes[idx % this.promoThemes.length];
        return {
          name: cat.name,
          icon: this.getCatIcon(cat.name),
          bg: theme.bg,
          textClass: theme.textClass,
          tagline: this.getTagline(cat.name),
          materials,
          marquee,
          dur: Math.max(20, Math.round(materials.length * 1.8)) + 's',
        } as CategoryRow;
      })
      .filter((r): r is CategoryRow => r !== null)
  );

  readonly visibleRows = computed(() => this.rows().slice(0, this.visibleCount()));
  readonly sectionTitle = computed(() => this.rows()[0]?.name ?? this.lang.t('automation'));
  readonly allVisible  = computed(() => this.visibleCount() >= this.rows().length);

  ngOnInit(): void {
    this.productService.getCategories().subscribe({
      next: cats => { this.rawCategories.set(cats); this.loading.set(false); },
      error: ()   => { this.loading.set(false); },
    });
  }

  loadMore(): void {
    this.visibleCount.update(n => Math.min(n + 2, this.rows().length));
  }

  showLess(): void {
    this.visibleCount.set(this.initialCount);
  }

  private getCatIcon(name: string): string {
    const lower = name.toLowerCase();
    for (const [kw, icon] of this.categoryIconMap) {
      if (lower.includes(kw)) return icon;
    }
    return 'category';
  }

  private getTagline(name: string): string {
    const lower = name.toLowerCase();
    for (const [kw, tl] of this.taglines) {
      if (lower.includes(kw)) return tl;
    }
    return 'Industrial Components';
  }

  isAdded(id: number): boolean {
    return this.addedIds().has(id);
  }

  addToCart(item: ApiMaterial): void {
    this.cart.addMaterial(item);
    this.addedIds.update(s => new Set([...s, item.id]));
    setTimeout(() => {
      this.addedIds.update(s => { const n = new Set(s); n.delete(item.id); return n; });
    }, 1500);
  }

  requestByMail(item: ApiMaterial): void {
    this.cart.addMaterial(item);
    this.router.navigate(['/cart']);
  }

  goToDetail(item: ApiMaterial): void {
    this.router.navigate(['/material', item.id], { state: { material: item } });
  }
}
