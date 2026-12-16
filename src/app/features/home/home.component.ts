import {
  Component, ChangeDetectionStrategy, inject, signal, HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeroCarouselComponent } from './sections/hero-carousel/hero-carousel.component';
import { CategorySidebarComponent } from './sections/category-sidebar/category-sidebar.component';
import { PromoBannersComponent } from './sections/promo-banners/promo-banners.component';
import { BrandHeroComponent } from './sections/brand-hero/brand-hero.component';
import { ZoiengChannelComponent } from './sections/zoieng-channel/zoieng-channel.component';
import { AutomationComponentsComponent } from './sections/automation-components/automation-components.component';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    HeroCarouselComponent,
    CategorySidebarComponent,
    PromoBannersComponent,
    BrandHeroComponent,
    ZoiengChannelComponent,
    AutomationComponentsComponent,
  ],
  template: `
  <main class="bg-transparent">
    <div class="shell pb-12">
      <div class="pt-5">
        <app-brand-hero />
      </div>

      <div class="mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
        <div class="panel p-4 sm:p-5">
          <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-zoeing-primary/10 text-zoeing-primary dark:bg-zoeing-accent/15 dark:text-zoeing-accent-light">
            <span class="material-icons text-[18px]">bolt</span>
          </span>
          <h3 class="mt-3 font-display text-base font-bold text-[var(--text-primary)]">Faster approvals</h3>
          <p class="mt-1.5 text-[13px] leading-6 text-[var(--text-muted)]">Clear specs and a short procurement flow, from search to quote.</p>
        </div>
        <div class="panel p-4 sm:p-5">
          <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-zoeing-primary/10 text-zoeing-primary dark:bg-zoeing-accent/15 dark:text-zoeing-accent-light">
            <span class="material-icons text-[18px]">factory</span>
          </span>
          <h3 class="mt-3 font-display text-base font-bold text-[var(--text-primary)]">Cross-industry coverage</h3>
          <p class="mt-1.5 text-[13px] leading-6 text-[var(--text-muted)]">Maintenance, utilities, manufacturing and automation in one catalogue.</p>
        </div>
        <div class="panel p-4 sm:p-5">
          <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-zoeing-accent/10 text-zoeing-accent-dark dark:bg-zoeing-accent/15 dark:text-zoeing-accent-light">
            <span class="material-icons text-[18px]">support_agent</span>
          </span>
          <h3 class="mt-3 font-display text-base font-bold text-[var(--text-primary)]">Expert support</h3>
          <p class="mt-1.5 text-[13px] leading-6 text-[var(--text-muted)]">Sourcing specialists on hand while you browse and order.</p>
        </div>
      </div>

      <!-- Dynamic split: collapsed = categories 25% / carousel 75%;
           expanded  = 50% / 50%. Widths animate via the column transition. -->
      <section class="mt-8 flex flex-col gap-4 lg:flex-row">
        <div class="flex w-full flex-col lg:w-[25%] lg:min-w-[15rem] transition-[width] duration-300 ease-out" [class.lg:w-[50%]]="catOpen()">
          <app-category-sidebar class="flex w-full flex-1 flex-col" [(open)]="catOpen" />
        </div>
        <div class="flex-1 min-w-0 transition-all duration-300 ease-out">
          <app-hero-carousel />
        </div>
      </section>

      <div class="mt-8">
        @defer (on viewport) {
          <app-automation-components />
        } @placeholder {
          <div class="my-6 h-64 animate-pulse rounded-2xl bg-[var(--surface-2)]"></div>
        }
      </div>
    </div>
  </main>

  <!-- ═══ FLOATING ELEMENTS ═══ -->

  <button class="fab fab-whatsapp" title="Chat on WhatsApp" (click)="openWhatsApp()">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  </button>

  <button class="fab fab-chat" style="bottom: 5.5rem;" title="Chat Now">
    <span class="material-icons">chat</span>
  </button>

  <button
    class="back-to-top"
    [class.visible]="showBackToTop()"
    (click)="scrollToTop()"
    title="Back to top"
  >
    <span class="material-icons text-sm">keyboard_arrow_up</span>
  </button>
  `,
})
export class HomeComponent {
  private cart = inject(CartService);

  readonly cartCount = this.cart.count;
  showBackToTop = signal(false);

  /** Category panel open state — drives the 25/75 → 50/50 column split */
  catOpen = signal(false);

  @HostListener('window:scroll')
  onScroll(): void {
    this.showBackToTop.set(window.scrollY > 300);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openWhatsApp(): void {
    window.open('https://wa.me/918XXXXXXXXX?text=Hello+ZO-Industrial+Engineering+Supplies', '_blank');
  }
}
