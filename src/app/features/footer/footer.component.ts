import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule],
  template: `
  <footer class="mt-12 border-t border-[var(--border)] bg-[var(--surface-card)]">

    <!-- News Ticker -->
    <div class="flex items-center gap-3 overflow-hidden bg-zoeing-primary py-2 text-white dark:bg-zoeing-primary-dark">
      <span class="ml-3 shrink-0 rounded bg-zoeing-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-zoeing-primary-dark">News</span>
      <div class="min-w-0 flex-1 overflow-hidden">
        <p class="animate-ticker whitespace-nowrap text-[13px] text-white/85">
          Instant quotes available — submit your BOM and get competitive pricing within 24 hours &nbsp;&nbsp;|&nbsp;&nbsp;
          Economy Series: Factory automation components at up to 50% below standard market price &nbsp;&nbsp;|&nbsp;&nbsp;
          Free 3D CAD downloads on select products — compatible with STEP, IGES, and DXF formats &nbsp;&nbsp;|&nbsp;&nbsp;
          In-stock items ship same day — free ground delivery across India on Economy Series orders &nbsp;&nbsp;|&nbsp;&nbsp;
          Technical support available for product selection, specifications, and custom requirements
        </p>
      </div>
    </div>

    <!-- Links -->
    <div class="shell grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">

      <div>
        <img
          src="assets/ZO_Industrial_Engineering_Supplies_Transparent.svg"
          alt="ZO-Industrial Engineering Supplies"
          class="logo-auto h-10 w-auto"
        />
        <p class="mt-4 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
          Industrial products, components and engineering supplies for oil &amp; gas, cooling, CNC, water treatment and cement operations.
        </p>
        <div class="mt-5 flex items-center gap-2">
          @for (social of socials; track social.label) {
            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-muted)] transition hover:border-zoeing-primary hover:text-zoeing-primary dark:hover:border-zoeing-accent dark:hover:text-zoeing-accent-light"
              [title]="social.label"
              [attr.aria-label]="social.label"
            >
              <span class="material-icons text-[18px]">{{ social.icon }}</span>
            </button>
          }
        </div>
      </div>

      @for (col of footerColumns; track col.title) {
        <div>
          <h4 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">{{ col.title }}</h4>
          <ul class="mt-4 space-y-2.5">
            @for (link of col.links; track link.label) {
              <li>
                <a
                  [routerLink]="link.route ?? null"
                  class="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-zoeing-primary dark:hover:text-zoeing-accent-light"
                >
                  @if (link.external) {
                    <span class="material-icons text-[14px]">open_in_new</span>
                  }
                  {{ link.label }}
                </a>
              </li>
            }
          </ul>
        </div>
      }
    </div>

    <!-- Bottom bar -->
    <div class="border-t border-[var(--border)] bg-[var(--surface-2)]">
      <div class="shell flex flex-col items-center justify-between gap-2 py-4 text-xs text-[var(--text-muted)] sm:flex-row">
        <p>© {{ year }} ZO-Industrial Engineering Supplies. All rights reserved.</p>
        <p class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <a href="tel:1800000000" class="inline-flex items-center gap-1.5 hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">
            <span class="material-icons text-[14px]">call</span> 1800-XXX-XXXX
          </a>
          <a href="mailto:support@zoieng.com" class="inline-flex items-center gap-1.5 hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">
            <span class="material-icons text-[14px]">mail</span> support&#64;zoieng.com
          </a>
        </p>
      </div>
    </div>
  </footer>
  `,
})
export class FooterComponent {
  protected lang = inject(LanguageService);
  readonly year = new Date().getFullYear();

  readonly paymentMethods = [
    { title: 'Credit Card', cards: ['Amex', 'Diners', 'Mastercard', 'RuPay'] },
    { title: 'Debit Card', cards: ['Visa', 'Mastercard', 'Maestro', 'RuPay'] },
    { title: 'Net Banking', cards: ['SBI', 'ICICI', 'HDFC', 'Axis', 'Kotak'] },
    { title: 'UPI', cards: ['BHIM', 'PhonePe', 'GPay', 'Paytm', 'WhatsApp Pay'] },
    { title: 'Cheque on Delivery', cards: ['Existing Customers Only'] },
    { title: 'Online Payment', cards: ['QR Code Available'] },
  ];

  readonly footerColumns = [
    { title: 'Customer Service', links: [
      { label: 'Register',        route: '/register',  external: false },
      { label: 'How To Use',      route: null,         external: false },
      { label: 'Catalog Request', route: null,         external: false },
      { label: 'Inquiry',         route: null,         external: false },
      { label: 'Sitemap',         route: null,         external: false },
    ] },
    { title: 'My Account', links: [
      { label: 'Request a Quote', route: '/quote',     external: false },
      { label: 'Cart',            route: '/cart',      external: false },
      { label: 'Order History',   route: null,         external: false },
      { label: 'Quote History',   route: null,         external: false },
    ] },
    // NOTE: 'About ZOIENG' and 'Related Sites' columns intentionally removed —
    // no real target URLs yet. Restore them (and md:grid-cols-4) when links exist.
  ];

  readonly socials = [
    { label: 'Facebook', icon: 'facebook', color: '#1877f2' },
    { label: 'LinkedIn', icon: 'link', color: '#0a66c2' },
    { label: 'YouTube', icon: 'smart_display', color: '#ff0000' },
    { label: 'Instagram', icon: 'photo_camera', color: '#e1306c' },
  ];
}
