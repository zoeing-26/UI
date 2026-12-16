import {
  Component, ChangeDetectionStrategy, inject, signal, HostListener, OnInit, OnDestroy, afterNextRender,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { ThemeService } from '../../core/services/theme.service';
import { LanguageService } from '../../core/services/language.service';
import { CartService } from '../../core/services/cart.service';

interface NavItem { labelKey: string; icon: string; link: string; exact?: boolean; }

@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
  <header class="site-header" [class.scrolled]="isScrolled()">

    <!-- Row 1: identity, search, account actions -->
    <div class="shell flex flex-wrap items-center gap-3 py-3 md:flex-nowrap md:gap-5">

      <a routerLink="/" class="shrink-0" aria-label="ZO-Industrial Engineering Supplies Home">
        <img
          src="assets/ZO_Industrial_Engineering_Supplies_Transparent.svg"
          alt="ZO-Industrial Engineering Supplies"
          class="logo-auto h-9 w-auto sm:h-10 md:h-11"
        />
      </a>

      <form class="relative order-last w-full min-w-0 basis-full md:order-none md:w-auto md:basis-0 md:flex-1" (ngSubmit)="triggerSearch()" role="search">
        <span class="material-icons pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-[var(--text-faint)]">search</span>
        <input
          type="search"
          class="search-field"
          [placeholder]="lang.t('search_placeholder')"
          [(ngModel)]="searchQuery"
          name="q"
          [attr.aria-label]="lang.t('search')"
        />
        <button type="submit" class="search-submit" [attr.aria-label]="lang.t('search')">
          <span class="material-icons text-[16px]">search</span>
          <span class="hidden sm:inline">{{ lang.t('search') }}</span>
        </button>
      </form>

      <div class="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          class="icon-btn"
          (click)="theme.toggle()"
          [title]="theme.isDark() ? 'Light Mode' : 'Dark Mode'"
          [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
        >
          <span class="material-icons text-[20px]">{{ theme.isDark() ? 'light_mode' : 'dark_mode' }}</span>
        </button>

        <a
          routerLink="/cart"
          class="icon-btn relative"
          [attr.aria-label]="lang.t('cart')"
        >
          <span class="material-icons text-[20px]">shopping_cart</span>
          @if (cartCount() > 0) {
            <span class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-zoeing-accent px-1 text-[9px] font-bold text-white">
              {{ cartCount() > 99 ? '99+' : cartCount() }}
            </span>
          }
        </a>

        <a
          routerLink="/login"
          class="hidden items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-zoeing-primary hover:bg-zoeing-primary hover:text-white sm:flex dark:hover:border-zoeing-accent dark:hover:bg-zoeing-accent dark:hover:text-zoeing-primary-dark"
        >
          <span class="material-icons text-[16px]">person</span>
          <span class="whitespace-nowrap">{{ lang.t('login') }}</span>
        </a>

        <button
          type="button"
          class="icon-btn lg:hidden"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="mobileMenuOpen()"
          aria-controls="mobile-navigation"
          [attr.aria-label]="lang.t('menu')"
        >
          <span class="material-icons">{{ mobileMenuOpen() ? 'close' : 'menu' }}</span>
        </button>
      </div>
    </div>

    <!-- Row 2: primary navigation -->
    <nav class="site-nav" aria-label="Primary navigation">
      <div class="shell flex items-center gap-1">

        <div class="hidden flex-1 items-center gap-0.5 lg:flex">
          @for (item of navItems; track item.link) {
            <a
              [routerLink]="item.link"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              class="nav-link"
            >
              <span class="material-icons text-[17px]">{{ item.icon }}</span>
              {{ lang.t(item.labelKey) }}
            </a>
          }
        </div>

        <div class="hidden items-center gap-2 py-2 lg:flex">
          <div class="flex items-center rounded-full border border-white/20 px-1 text-[11px] font-semibold">
            <button
              type="button"
              class="rounded-full px-2 py-1 transition"
              [class]="lang.lang() === 'en' ? 'bg-white/15 text-white' : 'text-white/65 hover:text-white'"
              (click)="setLang('en')"
            >EN</button>
            <button
              type="button"
              class="rounded-full px-2 py-1 transition"
              [class]="lang.lang() === 'hi' ? 'bg-white/15 text-white' : 'text-white/65 hover:text-white'"
              (click)="setLang('hi')"
            >हि</button>
          </div>

          <div class="relative" (click)="$event.stopPropagation()">
            <button
              type="button"
              class="nav-link rounded-full"
              (click)="toggleMore()"
              [attr.aria-expanded]="moreOpen()"
              aria-haspopup="menu"
            >
              {{ lang.t('more') }}
              <span class="material-icons text-base transition-transform" [class.rotate-180]="moreOpen()">expand_more</span>
            </button>

            @if (moreOpen()) {
              <div class="more-menu" role="menu">
                <a routerLink="/quote" (click)="closeMore()" class="more-menu-item" role="menuitem">
                  <span class="material-icons text-[16px]">description</span>
                  {{ lang.t('request_quote') }}
                </a>
                <a routerLink="/cart" (click)="closeMore()" class="more-menu-item" role="menuitem">
                  <span class="material-icons text-[16px]">shopping_cart</span>
                  {{ lang.t('cart') }}
                </a>
                <a routerLink="/register" (click)="closeMore()" class="more-menu-item" role="menuitem">
                  <span class="material-icons text-[16px]">person_add</span>
                  {{ lang.t('register') }}
                </a>
                <a routerLink="/about" (click)="closeMore()" class="more-menu-item" role="menuitem">
                  <span class="material-icons text-[16px]">info</span>
                  {{ lang.t('about') }}
                </a>
              </div>
            }
          </div>

          <a routerLink="/quote" [queryParams]="{ fresh: '1' }" class="quote-cta">
            <span class="material-icons text-[16px]">description</span>
            {{ lang.t('quote_order') }}
          </a>
        </div>

        <a routerLink="/quote" [queryParams]="{ fresh: '1' }"
           class="ml-auto flex items-center gap-2 py-3 text-sm font-bold text-white lg:hidden">
          <span class="material-icons text-[18px]">description</span>
          {{ lang.t('quote_order') }}
        </a>
      </div>

      @if (mobileMenuOpen()) {
        <div id="mobile-navigation" class="mobile-menu animate-fade-slide lg:hidden">
          <div class="shell py-2">
            @for (item of navItems; track item.link) {
              <a
                [routerLink]="item.link"
                (click)="closeMobileMenu()"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                class="mobile-nav-link"
              >
                <span class="material-icons text-[18px]">{{ item.icon }}</span>
                {{ lang.t(item.labelKey) }}
              </a>
            }

            <div class="flex items-center justify-between gap-3 py-3">
              <a routerLink="/login" (click)="closeMobileMenu()" class="flex items-center gap-1.5 text-sm font-semibold text-white/85 hover:text-white">
                <span class="material-icons text-[17px]">person</span>
                {{ lang.t('login') }}
              </a>
              <div class="flex items-center rounded-full border border-white/20 px-1 text-[11px] font-semibold">
                <button
                  type="button"
                  class="rounded-full px-2 py-1 transition"
                  [class]="lang.lang() === 'en' ? 'bg-white/15 text-white' : 'text-white/65 hover:text-white'"
                  (click)="setLang('en')"
                >EN</button>
                <button
                  type="button"
                  class="rounded-full px-2 py-1 transition"
                  [class]="lang.lang() === 'hi' ? 'bg-white/15 text-white' : 'text-white/65 hover:text-white'"
                  (click)="setLang('hi')"
                >हि</button>
              </div>
            </div>

            <a routerLink="/quote" [queryParams]="{ fresh: '1' }" (click)="closeMobileMenu()" class="quote-cta mb-3 w-full justify-center py-2.5">
              <span class="material-icons text-[17px]">description</span>
              {{ lang.t('quote_order') }}
            </a>
          </div>
        </div>
      }
    </nav>
  </header>
  `,
})
export class HeaderComponent implements OnInit, OnDestroy {
  protected theme = inject(ThemeService);
  protected lang  = inject(LanguageService);
  protected cart  = inject(CartService);
  private router  = inject(Router);

  searchQuery    = '';
  isScrolled     = signal(false);
  mobileMenuOpen = signal(false);
  moreOpen       = signal(false);

  readonly cartCount = this.cart.count;

  private navSub?: Subscription;

  constructor() {
    // Browser-only: correct layout state after hydration (ngOnInit does not
    // re-run for hydrated components, so resize alone would miss it).
    afterNextRender(() => this.updateLayoutState());
  }

  readonly navItems: NavItem[] = [
    { labelKey: 'home',          icon: 'home',       link: '/',             exact: true },
    { labelKey: 'manufacturers', icon: 'factory',    link: '/manufacturers' },
    { labelKey: 'inventory',     icon: 'inventory_2', link: '/inventory' },
    { labelKey: 'about',         icon: 'info',       link: '/about' },
    { labelKey: 'assistant',     icon: 'support_agent', link: '/assistant' },
  ];

  ngOnInit(): void {
    this.updateLayoutState();

    this.navSub = this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        const tree = this.router.parseUrl(e.urlAfterRedirects);
        this.searchQuery = tree.queryParams['q'] ?? '';
        this.closeMobileMenu();
        this.closeMore();
      });
  }

  ngOnDestroy(): void { this.navSub?.unsubscribe(); }

  @HostListener('window:scroll') onScroll(): void { this.isScrolled.set(window.scrollY > 60); }

  @HostListener('window:resize') onResize(): void { this.updateLayoutState(); }

  /** Close dropdowns when clicking outside the More menu. */
  @HostListener('document:click') onDocumentClick(): void { this.closeMore(); }

  @HostListener('document:keydown.escape') onEscape(): void {
    this.closeMore();
    this.closeMobileMenu();
  }

  private updateLayoutState(): void {
    // SSR guard: window is undefined during server rendering
    if (typeof window === 'undefined') return;
    // Must match the CSS breakpoint: desktop nav is `lg:flex` (>=1024) and the
    // hamburger is `lg:hidden` (hidden >=1024).
    if (window.innerWidth >= 1024) {
      this.mobileMenuOpen.set(false);
      this.moreOpen.set(false);
    }
  }

  triggerSearch(): void {
    const q = this.searchQuery.trim();
    if (q) {
      this.router.navigate(['/inventory'], { queryParams: { q } });
    }
  }

  setLang(l: 'en' | 'hi'): void { this.lang.setLanguage(l); }
  toggleMobileMenu(): void { this.mobileMenuOpen.set(!this.mobileMenuOpen()); this.closeMore(); }
  closeMobileMenu(): void { this.mobileMenuOpen.set(false); }
  toggleMore(): void { this.moreOpen.set(!this.moreOpen()); }
  closeMore(): void { this.moreOpen.set(false); }
}
