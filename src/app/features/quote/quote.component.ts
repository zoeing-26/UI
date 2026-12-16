import {
  Component, ChangeDetectionStrategy, inject, signal, computed, OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { SafeStorageService } from '../../core/services/safe-storage.service';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { LayoutWrapperComponent } from '../../shared/components/layouts/layout-wrapper.component';
import { UserProfile } from '../../models/product.model';

interface QuoteItem {
  id: number | string;
  name: string;
  product_code: string;
  image: string | null;
  price: number;
  qty: number;
  industry?: string;
}

const STORAGE_KEY = 'quoteItems';
type Step         = 'method' | 'details' | 'submitted';
type MethodCard   = 'guest' | 'returning' | 'new' | null;
type CustomerType = 'individual' | 'company';

@Component({
  selector: 'app-quote',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe, LayoutWrapperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <app-layout-wrapper layoutType="full">
    <!-- Mobile: single column, natural page scroll; lg+: fixed-height app shell -->
    <div class="flex flex-col bg-[var(--surface-base)] lg:h-screen lg:flex-row lg:overflow-hidden">
      <!-- Desktop guide rail: hidden on mobile (steps shown inline below) -->
      <aside class="z-20 hidden w-80 shrink-0 flex-col overflow-hidden border-r border-[var(--border)] bg-[var(--surface-card)] lg:flex">
        <div class="border-b border-[var(--border)] p-6">
          <p class="page-eyebrow mb-1.5">
            <span class="h-1.5 w-1.5 rounded-full bg-zoeing-accent"></span>
            Procurement guide
          </p>
          <h1 class="font-display text-2xl font-bold leading-tight text-[var(--text-primary)]">
            Request for quote
          </h1>
        </div>

        <div class="flex-1 overflow-y-auto p-6 space-y-8">
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-6 h-6 rounded-full bg-zoeing-primary text-white text-[10px] flex items-center justify-center font-bold"
                   [class.ring-4]="step() === 'method'" [class.ring-zoeing-accent]="step() === 'method'">1</div>
              <h3 class="text-sm font-bold uppercase tracking-wide text-[var(--text-primary)]">Configuration</h3>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed pl-9">
              Review your technical requirements and define your procurement method.
            </p>
          </div>

          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-6 h-6 rounded-full bg-[var(--surface-3)] text-white text-[10px] flex items-center justify-center font-bold"
                   [class.bg-zoeing-primary]="step() === 'details'"
                   [class.ring-4]="step() === 'details'" [class.ring-zoeing-accent]="step() === 'details'">2</div>
              <h3 class="text-sm font-bold uppercase tracking-wide text-[var(--text-primary)]">Identity</h3>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed pl-9">
              Provide corporate details to ensure pricing aligns with your industry sector.
            </p>
          </div>

          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-6 h-6 rounded-full bg-[var(--surface-3)] text-white text-[10px] flex items-center justify-center font-bold"
                   [class.bg-zoeing-primary]="step() === 'submitted'">3</div>
              <h3 class="text-sm font-bold uppercase tracking-wide text-[var(--text-primary)]">Finalization</h3>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed pl-9">
              Our technical sourcing team will verify specifications and issue your quote.
            </p>
          </div>

          <div class="mt-12 p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
            <div class="flex items-center gap-2 text-zoeing-primary dark:text-zoeing-accent-light mb-2">
              <span class="material-icons text-sm">info</span>
              <span class="text-[11px] font-bold uppercase">Technical Tip</span>
            </div>
            <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Including a Bill of Materials (BOM) or 3D CAD file reduces lead time by up to 40%.
            </p>
          </div>
        </div>

        <div class="p-6 border-t border-[var(--border)] bg-[var(--surface-2)]">
          <a routerLink="/" class="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-zoeing-primary dark:hover:text-zoeing-accent-light">
            <span class="material-icons text-sm">arrow_back</span> Back to Home
          </a>
        </div>
      </aside>

      <main class="flex-1 relative">
        <div class="max-w-5xl mx-auto p-4 sm:p-6 lg:p-12">
          <!-- Mobile step indicator (replaces the desktop side rail) -->
          <div class="lg:hidden mb-6 flex items-center gap-2">
            @for (s of ['method', 'details', 'submitted']; track s; let i = $index) {
              <div class="flex items-center gap-2" [class.opacity-40]="step() !== s">
                <div class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                     [class]="step() === s ? 'bg-zoeing-primary text-white' : 'bg-[var(--surface-3)] text-[var(--text-secondary)]'">
                  {{ i + 1 }}
                </div>
                @if (i < 2) {
                  <div class="w-6 h-px bg-[var(--surface-3)]"></div>
                }
              </div>
            }
            <span class="ml-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
              {{ step() === 'method' ? 'Identity Method' : (step() === 'details' ? 'Corporate Identity' : 'Submitted') }}
            </span>
          </div>

          @if (step() === 'submitted') {
            <div class="flex flex-col items-center justify-center min-h-[60vh] text-center">
              <div class="w-20 h-20 rounded-full bg-zoeing-success/10 flex items-center justify-center mb-6">
                <span class="material-icons text-5xl text-zoeing-success">check_circle</span>
              </div>
              <h2 class="text-3xl font-display font-black text-zoeing-primary dark:text-zoeing-accent-light mb-3">Quote Submitted!</h2>
              <p class="text-[var(--text-muted)] max-w-md mb-8 text-lg">
                Thank you. Our technical sourcing team will review your requirements and contact you within 24 hours.
              </p>
              <div class="flex gap-4">
                <a routerLink="/inventory" class="px-6 py-3 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-3)] transition-colors">
                  Continue Shopping
                </a>
                <a routerLink="/" class="px-6 py-3 rounded-lg bg-zoeing-primary text-white text-sm font-bold hover:bg-zoeing-primary-light transition-colors">
                  Return Home
                </a>
              </div>
            </div>
          } @else {
            <div class="grid lg:grid-cols-12 gap-12">
              <div class="lg:col-span-7 space-y-6">
                <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 class="font-display text-lg font-bold text-[var(--text-primary)]">Your request</h2>
                  @if (items().length > 0) {
                    <button (click)="clearAll()" class="text-[10px] font-bold text-zoeing-danger hover:text-zoeing-danger uppercase tracking-wider flex items-center gap-1 transition-colors">
                      <span class="material-icons text-xs">delete_sweep</span> Clear All
                    </button>
                  }
                </div>

                @if (items().length === 0) {
                  <div class="empty-state">
                    <span class="material-icons text-4xl text-[var(--text-faint)]">inventory_2</span>
                    <p class="text-[var(--text-muted)]">No components added to your request yet.</p>
                    <a routerLink="/inventory" class="btn-primary mt-3">Browse inventory</a>
                  </div>
                } @else {
                  <div class="space-y-3">
                    @for (item of items(); track item.id) {
                      <div class="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-card)] p-3 shadow-sm transition-colors hover:border-zoeing-accent/50">
                        <div class="w-12 h-12 rounded-lg bg-[var(--surface-3)] flex items-center justify-center overflow-hidden shrink-0">
                          @if (item.image) {
                            <img [src]="item.image" [alt]="item.name" class="w-full h-full object-contain p-1" />
                          } @else {
                            <span class="material-icons text-[var(--text-faint)] text-xl">image</span>
                          }
                        </div>
                        <div class="flex-1 min-w-0">
                          <p class="text-sm font-bold text-[var(--text-primary)] truncate">{{ item.name }}</p>
                          <p class="text-[10px] font-mono text-[var(--text-faint)]">{{ item.product_code }}</p>
                        </div>
                        <div class="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-3)] px-1 py-0.5">
                          <button (click)="updateQty(item.id,-1)" [disabled]="item.qty<=1" class="w-11 h-11 flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light disabled:opacity-30" [attr.aria-label]="'Decrease quantity of ' + item.name">
                            <span class="material-icons text-base">remove</span>
                          </button>
                          <span class="text-sm font-bold w-6 text-center">{{ item.qty }}</span>
                          <button (click)="updateQty(item.id,1)" class="w-11 h-11 flex items-center justify-center text-[var(--text-muted)] hover:text-zoeing-primary dark:hover:text-zoeing-accent-light" [attr.aria-label]="'Increase quantity of ' + item.name">
                            <span class="material-icons text-base">add</span>
                          </button>
                        </div>
                        <button (click)="removeItem(item.id)" class="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-faint)] hover:text-zoeing-danger transition-colors" [attr.aria-label]="'Remove ' + item.name">
                          <span class="material-icons text-sm">close</span>
                        </button>
                      </div>
                    }
                  </div>
                }

                <div class="rounded-2xl border border-[var(--border)] bg-[var(--surface-card)] overflow-hidden shadow-sm">
                  <button (click)="showManualForm.set(!showManualForm())" class="w-full flex items-center justify-between p-4 text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-3)] transition-colors">
                    <span class="flex items-center gap-2">
                      <span class="material-icons text-sm text-zoeing-accent dark:text-zoeing-accent-light">add_circle</span> Add Custom Component
                    </span>
                    <span class="material-icons transition-transform" [class.rotate-180]="showManualForm()">expand_more</span>
                  </button>

                  @if (showManualForm()) {
                    <div class="p-4 border-t border-[var(--border-light)] bg-[var(--surface-2)] space-y-4">
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="col-span-2">
                          <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Product Name *</label>
                          <input type="text" [(ngModel)]="manualForm.name" class="field w-full" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Brand</label>
                          <input type="text" [(ngModel)]="manualForm.brand" class="field w-full" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Product Code</label>
                          <input type="text" [(ngModel)]="manualForm.product_code" class="field w-full" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Quantity *</label>
                          <input type="number" inputmode="numeric" min="1" [(ngModel)]="manualForm.qty" class="field w-full" />
                        </div>
                        <div class="flex items-end">
                          <button (click)="addManualItem()" class="w-full min-h-[44px] py-2.5 bg-zoeing-primary text-white text-xs font-bold rounded-lg hover:bg-zoeing-primary-light transition-colors">
                            Add to List
                          </button>
                        </div>
                      </div>

                      @if (manualFormError()) {
                        <p class="text-[11px] text-zoeing-danger flex items-center gap-1">
                          <span class="material-icons text-xs">error</span> {{ manualFormError() }}
                        </p>
                      }
                    </div>
                  }
                </div>

                <div class="p-6 rounded-2xl border-2 border-dashed border-[var(--border)] text-center cursor-pointer hover:border-zoeing-accent transition-colors group" (click)="fileInput.click()">
                  <div class="w-12 h-12 rounded-full bg-[var(--surface-3)] flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                    <span class="material-icons text-[var(--text-faint)] group-hover:text-zoeing-accent">cloud_upload</span>
                  </div>
                  <p class="text-sm font-bold text-[var(--text-secondary)]">Upload BOM / Drawing</p>
                  <p class="text-[11px] text-[var(--text-faint)] mt-1">PDF, Excel, STEP, DXF supported</p>
                  <input type="file" multiple (change)="onFileSelected($event)" class="hidden" #fileInput />
                </div>

                @if (selectedFiles().length > 0) {
                  <div class="grid grid-cols-2 gap-2">
                    @for (f of selectedFiles(); track f.name; let fi = $index) {
                      <div class="flex items-center justify-between p-2 bg-[var(--surface-card)] border border-[var(--border)] rounded-lg text-[11px]">
                        <span class="truncate flex items-center gap-1">
                          <span class="material-icons text-xs text-[var(--text-faint)]">insert_drive_file</span> {{ f.name }}
                        </span>
                        <button (click)="removeFile(fi)" class="text-[var(--text-faint)] hover:text-zoeing-danger">
                          <span class="material-icons text-xs">close</span>
                        </button>
                      </div>
                    }
                  </div>
                }

                @if (items().length > 0) {
                  <div class="p-6 rounded-2xl bg-zoeing-primary dark:bg-zoeing-primary-dark text-white shadow-xl relative overflow-hidden">
                    <div class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16"></div>
                    <div class="relative z-10">
                      <p class="text-[10px] font-bold uppercase tracking-widest text-zoeing-accent dark:text-zoeing-accent-light mb-4">Estimated Value</p>
                      <div class="flex items-end justify-between">
                        <div>
                          <p class="text-3xl font-display font-black">{{ grandTotal() | inrCurrency }}</p>
                          <p class="text-[10px] text-white/60 uppercase mt-1">Incl. GST (18%)</p>
                        </div>
                        <div class="text-right">
                          <p class="text-xs font-bold">Items: {{ items().length }}</p>
                          <p class="text-xs text-white/60">POR: {{ porCount() }}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                }
              </div>

              <div class="lg:col-span-5">
                @if (step() === 'method') {
                  <div class="space-y-4 lg:sticky lg:top-12">
                    <h3 class="text-lg font-bold text-zoeing-primary dark:text-zoeing-accent-light">Identity Method</h3>

                    <div class="space-y-3">
                      @for (m of methodCards; track m) {
                        <div class="rounded-2xl border border-[var(--border)] bg-[var(--surface-card)] overflow-hidden transition-all" [class.ring-2]="openCard() === m" [class.ring-zoeing-accent]="openCard() === m">
                          <button (click)="toggleCard(m)" class="w-full flex items-center justify-between p-4 text-left">
                            <div>
                              <p class="font-bold text-sm text-[var(--text-primary)] uppercase tracking-tight">
                                {{ m === 'guest' ? 'Guest Checkout' : (m === 'returning' ? 'Returning Customer' : 'New Customer') }}
                              </p>
                              <p class="text-xs text-[var(--text-muted)]">
                                {{ m === 'guest' ? 'Continue without an account' : (m === 'returning' ? 'Login for faster experience' : 'Track orders and history') }}
                              </p>
                            </div>
                            <span class="material-icons text-[var(--text-faint)] transition-transform" [class.rotate-180]="openCard() === m">expand_more</span>
                          </button>

                          @if (openCard() === m) {
                            <div class="p-4 pt-0 space-y-3 border-t border-[var(--border-light)]">
                              @if (m === 'guest') {
                                <div class="space-y-2">
                                  <input type="text" [(ngModel)]="guestForm.name" placeholder="Full Name *" class="field w-full" />
                                  <input type="email" [(ngModel)]="guestForm.email" placeholder="Email *" class="field w-full" />
                                  <input type="tel" [(ngModel)]="guestForm.phone" placeholder="Phone *" class="field w-full" />
                                  <button (click)="continueAsGuest()" class="w-full py-2 bg-zoeing-primary text-white text-xs font-bold rounded-lg hover:bg-zoeing-primary-light transition-colors">Continue</button>
                                </div>
                              } @else if (m === 'returning') {
                                <div class="space-y-2">
                                  @if (auth.isLoggedIn()) {
                                    <div class="p-3 bg-zoeing-success/10 rounded-lg flex items-center gap-3 mb-3">
                                      <span class="material-icons text-sm text-zoeing-success">account_circle</span>
                                      <span class="text-xs font-bold text-zoeing-success">{{ auth.user()?.name }}</span>
                                    </div>
                                    <button (click)="continueAsReturning()" class="w-full py-2 bg-zoeing-primary text-white text-xs font-bold rounded-lg">Continue as {{ auth.user()?.name }}</button>
                                  } @else {
                                    <input type="email" [(ngModel)]="loginForm.email" placeholder="Email *" class="field w-full" />
                                    <input type="password" [(ngModel)]="loginForm.password" placeholder="Password *" class="field w-full" />
                                    <button (click)="continueAsReturning()" class="w-full py-2 bg-zoeing-primary text-white text-xs font-bold rounded-lg disabled:opacity-50" [disabled]="submitting()">
                                      {{ submitting() ? 'Logging in...' : 'Login and Continue' }}
                                    </button>
                                  }
                                </div>
                              } @else {
                                <div class="space-y-2">
                                  <input type="email" [(ngModel)]="registerForm.email" placeholder="Email *" class="field w-full" />
                                  <input type="password" [(ngModel)]="registerForm.password" placeholder="Password *" class="field w-full" />
                                  <input type="password" [(ngModel)]="registerForm.confirmPassword" placeholder="Confirm Password *" class="field w-full" />
                                  <button (click)="continueAsNew()" class="w-full py-2 bg-zoeing-primary text-white text-xs font-bold rounded-lg">Sign up and Continue</button>
                                </div>
                              }
                            </div>
                          }
                        </div>
                      }
                    </div>

                    @if (authError()) {
                      <div class="p-3 rounded-lg notice notice-error text-xs flex items-center gap-2">
                        <span class="material-icons text-sm">error</span> {{ authError() }}
                      </div>
                    }
                  </div>
                } @else {
                  <div class="bg-[var(--surface-card)] border border-[var(--border)] rounded-3xl p-4 sm:p-6 shadow-sm space-y-6 lg:sticky lg:top-12">
                    <div class="flex items-center gap-3">
                      <button (click)="backToMethod()" class="p-2 rounded-full hover:bg-[var(--surface-3)] text-[var(--text-faint)] transition-colors">
                        <span class="material-icons text-xl">arrow_back</span>
                      </button>
                      <h3 class="font-display font-black text-xl text-zoeing-primary dark:text-zoeing-accent-light uppercase tracking-tight">Corporate Identity</h3>
                    </div>
                    <div class="flex p-1 bg-[var(--surface-3)] rounded-xl">
                      <button (click)="customerType.set('individual')" [class]="customerType() === 'individual' ? 'bg-[var(--surface-card)] dark:bg-[var(--surface-3)] text-zoeing-primary dark:text-zoeing-accent-light shadow-sm' : 'text-[var(--text-muted)]'" class="flex-1 py-2 text-xs font-bold rounded-lg transition-all">Individual</button>
                      <button (click)="customerType.set('company')" [class]="customerType() === 'company' ? 'bg-[var(--surface-card)] dark:bg-[var(--surface-3)] text-zoeing-primary dark:text-zoeing-accent-light shadow-sm' : 'text-[var(--text-muted)]'" class="flex-1 py-2 text-xs font-bold rounded-lg transition-all">Company</button>
                    </div>
                    <div class="space-y-4">
                      <div>
                        <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Full Name *</label>
                        <input type="text" [(ngModel)]="detailsForm.full_name" class="field w-full" [class.is-invalid]="formErrors()['full_name']" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Email *</label>
                        <input type="email" [(ngModel)]="detailsForm.email" class="field w-full" [class.is-invalid]="formErrors()['email']" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Phone *</label>
                        <input type="tel" [(ngModel)]="detailsForm.phone" class="field w-full" [class.is-invalid]="formErrors()['phone']" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Company Name {{ customerType() === 'company' ? '*' : '(Optional)' }}</label>
                        <input type="text" [(ngModel)]="detailsForm.company_name" class="field w-full" [class.is-invalid]="formErrors()['company_name']" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold uppercase text-[var(--text-faint)] mb-1">Requirements / Message</label>
                        <textarea [(ngModel)]="detailsForm.message" rows="3" class="field w-full resize-none"></textarea>
                      </div>
                    </div>

                    <button (click)="submitDetails()" [disabled]="submitting() || items().length === 0" class="w-full py-3 bg-zoeing-primary text-white text-sm font-black uppercase tracking-widest rounded-xl hover:bg-zoeing-primary-light transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      @if (submitting()) {
                        <span class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                      } @else {
                        <span class="material-icons text-sm">send</span> Submit Request
                      }
                    </button>

                    @if (items().length === 0) {
                      <p class="text-center text-[10px] text-zoeing-danger font-bold uppercase">Add at least one product to continue</p>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </main>
    </div>
  </app-layout-wrapper>
  `,

})
export class QuoteComponent implements OnInit {
  private productService = inject(ProductService);
  private route          = inject(ActivatedRoute);
  private cart           = inject(CartService);
  protected auth         = inject(AuthService);
  private storage        = inject(SafeStorageService);

  step         = signal<Step>('method');
  openCard     = signal<MethodCard>(null);
  customerType = signal<CustomerType>('individual');
  methodCards: MethodCard[] = ['guest', 'returning', 'new'];

  items         = signal<QuoteItem[]>([]);
  selectedFiles = signal<File[]>([]);
  submitting    = signal(false);
  apiResponse   = signal<unknown>(null);
  apiError      = signal<string | null>(null);
  authError     = signal<string | null>(null);
  formErrors    = signal<Record<string, string>>({});

  subtotal         = computed(() => this.items().reduce((s, i) => s + i.price * i.qty, 0));
  gst              = computed(() => Math.round(this.subtotal() * 0.18));
  grandTotal       = computed(() => this.subtotal() + this.gst());
  porCount         = computed(() => this.items().filter(i => i.price === 0).length);

  showManualForm = signal(false);
  manualFormError = signal<string | null>(null);
  manualForm = { name: '', brand: '', product_code: '', qty: 1 };

  guestForm    = { name: '', email: '', phone: '' };
  loginForm    = { email: '', password: '' };
  registerForm = { email: '', password: '', confirmPassword: '' };
  detailsForm = { full_name: '', email: '', phone: '', company_name: '', message: '' };

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      const u = this.auth.user();
      if (u) {
        this.prefillUserDetails(u);
      } else {
        this.openCard.set('guest');
      }
    } else {
      this.openCard.set('guest');
    }

    if (this.route.snapshot.queryParams['fresh']) {
      this.items.set([]);
      return;
    }

    const searchTerm = this.storage.getItem('quoteSearch');
    if (searchTerm) {
      this.manualForm.name = searchTerm;
      this.showManualForm.set(true);
      this.storage.removeItem('quoteSearch');
    }

    const fromMatCart: QuoteItem[] = this.cart.matItems().map(i => ({
      id: i.materialId,
      name: i.material.name ?? i.material.product_code,
      product_code: i.material.product_code ?? '',
      image: i.material.image ?? null,
      price: i.price,
      qty: i.qty,
      industry: i.material.industry ?? undefined,
    }));

    const fromProductCart: QuoteItem[] = this.cart.items().map(i => ({
      id: i.productId,
      name: i.product.name,
      product_code: i.product.partNumber ?? String(i.productId),
      image: i.product.image ?? null,
      price: i.price,
      qty: i.qty,
    }));

    let fromStorage: QuoteItem[] = [];
    try {
      const raw: unknown[] = JSON.parse(this.storage.getItem(STORAGE_KEY) || '[]');
      fromStorage = raw.map((item: any) => item?.product
        ? { id: item.product.id, name: item.product.name,
            product_code: item.product.partNumber ?? String(item.product.id),
            image: item.product.image ?? null, price: item.product.price ?? 0, qty: item.quantity ?? 1 }
        : { id: item.id, name: item.name, product_code: item.product_code ?? '',
            image: item.image ?? null, price: item.price ?? 0, qty: item.qty ?? 1,
            industry: item.industry } as QuoteItem
      );
    } catch { /* ignore */ }

    const cartIds = new Set([
      ...fromMatCart.map(i => String(i.id)),
      ...fromProductCart.map(i => String(i.id)),
    ]);
    const uniqueStorage = fromStorage.filter(i => !cartIds.has(String(i.id)));

    this.items.set([...fromMatCart, ...fromProductCart, ...uniqueStorage]);
  }

  toggleCard(card: MethodCard): void {
    this.openCard.set(this.openCard() === card ? null : card);
    this.authError.set(null);
  }

  continueAsGuest(): void {
    if (!this.guestForm.name || !this.guestForm.email || !this.guestForm.phone) {
      this.authError.set('Please fill in all required fields.');
      return;
    }
    this.detailsForm.full_name = this.guestForm.name;
    this.detailsForm.email     = this.guestForm.email;
    this.detailsForm.phone     = this.guestForm.phone;
    this.authError.set(null);
    this.step.set('details');
  }

  continueAsReturning(): void {
    if (this.auth.isLoggedIn()) {
      const u = this.auth.user();
      if (u) this.prefillUserDetails(u);
      return;
    }
    if (!this.loginForm.email || !this.loginForm.password) {
      this.authError.set('Please enter your email and password.');
      return;
    }
    this.submitting.set(true);
    this.authError.set(null);
    this.auth.login({ email: this.loginForm.email, password: this.loginForm.password }).subscribe({
      next: () => {
        const u = this.auth.user();
        if (u) this.prefillUserDetails(u);
        this.submitting.set(false);
      },
      error: (err) => {
        this.submitting.set(false);
        this.authError.set(err?.error?.message ?? err?.message ?? 'Login failed. Please check your credentials.');
      },
    });
  }

  continueAsNew(): void {
    if (!this.registerForm.email || !this.registerForm.password) {
      this.authError.set('Please fill in all required fields.');
      return;
    }
    if (this.registerForm.password !== this.registerForm.confirmPassword) {
      this.authError.set('Passwords do not match.');
      return;
    }
    this.detailsForm.email = this.registerForm.email;
    this.authError.set(null);
    this.step.set('details');
  }

  backToMethod(): void {
    this.step.set('method');
    this.apiError.set(null);
    this.formErrors.set({});
  }

  submitDetails(): void {
    const e: Record<string, string> = {};
    if (!this.detailsForm.full_name.trim()) e['full_name'] = 'Full name is required.';
    if (!this.detailsForm.email.trim())     e['email']     = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.detailsForm.email)) e['email'] = 'Enter a valid email.';
    if (!this.detailsForm.phone.trim())     e['phone']     = 'Phone is required.';
    if (this.customerType() === 'company' && !this.detailsForm.company_name.trim())
      e['company_name'] = 'Company name is required for company accounts.';
    if (this.items().length === 0) e['items'] = 'Add at least one product before submitting.';
    this.formErrors.set(e);
    if (Object.keys(e).length > 0) return;

    const payload = {
      user_name:     this.detailsForm.full_name.trim(),
      email:         this.detailsForm.email.trim(),
      phone_number:  this.detailsForm.phone.trim(),
      company_name:  this.detailsForm.company_name.trim() || undefined,
      customer_type: this.customerType(),
      message:      this.detailsForm.message.trim(),
      materials: this.items().map(i => ({
        product_code: i.product_code,
        name:         i.name,
        quantity:     i.qty,
      })),
    };

    this.submitting.set(true);
    this.apiError.set(null);

    this.productService.createEnquiry(payload).subscribe({
      next: () => {
        this.step.set('submitted');
        this.submitting.set(false);
        this.storage.removeItem(STORAGE_KEY);
        this.cart.clear();
      },
      error: (err) => {
        this.submitting.set(false);
        this.apiError.set(err?.error?.message ?? err?.message ?? 'Submission failed. Please try again.');
      },
    });
  }

  updateQty(id: number | string, delta: number): void {
    this.items.update(l => l.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));
    this.persist();
  }

  removeItem(id: number | string): void {
    this.items.update(l => l.filter(i => i.id !== id));
    this.persist();
  }

  clearAll(): void {
    this.items.set([]);
    this.storage.removeItem(STORAGE_KEY);
  }

  addManualItem(): void {
    if (!this.manualForm.name.trim()) {
      this.manualFormError.set('Product name is required.');
      return;
    }
    if (!this.manualForm.qty || this.manualForm.qty < 1) {
      this.manualFormError.set('Quantity must be at least 1.');
      return;
    }
    this.manualFormError.set(null);
    const newItem: QuoteItem = {
      id: `manual-${Date.now()}`,
      name: this.manualForm.name.trim(),
      product_code: this.manualForm.product_code.trim()
        ? (this.manualForm.brand.trim()
            ? `${this.manualForm.brand.trim()} · ${this.manualForm.product_code.trim()}`
            : this.manualForm.product_code.trim())
        : (this.manualForm.brand.trim() || '—'),
      image: null,
      price: 0,
      qty: Number(this.manualForm.qty),
    };
    this.items.update(l => [...l, newItem]);
    this.persist();
    this.manualForm = { name: '', brand: '', product_code: '', qty: 1 };
    this.showManualForm.set(false);
  }

  private prefillUserDetails(u: UserProfile): void {
    this.detailsForm.full_name    = u.name;
    this.detailsForm.email        = u.email;
    this.detailsForm.company_name = u.company ?? '';
    if (u.company) this.customerType.set('company');
    this.step.set('details');
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.selectedFiles.update(f => [...f, ...Array.from(input.files!)]);
  }

  removeFile(index: number): void {
    this.selectedFiles.update(f => f.filter((_, i) => i !== index));
  }

  private persist(): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
  }
}
