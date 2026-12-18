import {
  ChangeDetectionStrategy, Component, DestroyRef, HostListener, inject, signal,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RagService } from './rag.service';
import { RagChatComponent } from './rag-chat.component';

@Component({
  selector: 'app-assistant-widget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RagChatComponent],
  template: `
    @if (!isOpen()) {
      <button
        type="button"
        class="assistant-fab"
        (click)="openWidget()"
        aria-label="Open product assistant"
        aria-controls="assistant-dialog"
        [attr.aria-expanded]="false"
        title="Ask the product assistant"
      >
        <span class="material-icons text-[26px]">smart_toy</span>
        <span class="assistant-fab-dot" aria-hidden="true"></span>
      </button>
    }

    @if (isOpen()) {
      <div
        class="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm"
        (click)="closeWidget()"
        aria-hidden="true"
      ></div>

      <section
        id="assistant-dialog"
        class="assistant-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-dialog-title"
      >
        <header class="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface-card)] px-4 py-3">
          <span class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zoeing-primary text-white dark:bg-zoeing-accent dark:text-zoeing-primary-dark">
            <span class="material-icons text-[22px]">smart_toy</span>
            <span class="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--surface-card)] bg-emerald-500"></span>
          </span>

          <div class="min-w-0 flex-1">
            <h2 id="assistant-dialog-title" class="font-display text-sm font-bold text-[var(--text-primary)]">
              Product assistant
            </h2>
            <p class="truncate text-[11px] text-[var(--text-muted)]">
              Search the ZO-Industrial catalogue
            </p>
          </div>

          @if (messages().length > 0) {
            <button
              type="button"
              class="icon-btn h-9 w-9 disabled:cursor-not-allowed disabled:opacity-40"
              (click)="clearChat()"
              [disabled]="loading()"
              aria-label="Clear chat"
              title="Clear chat"
            >
              <span class="material-icons text-[18px]">delete_sweep</span>
            </button>
          }

          <button
            type="button"
            class="icon-btn h-9 w-9"
            (click)="closeWidget()"
            aria-label="Close assistant"
            title="Close"
          >
            <span class="material-icons text-[20px]">close</span>
          </button>
        </header>

        <app-rag-chat />

        <p class="border-t border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-center text-[10px] leading-4 text-[var(--text-faint)]">
          Answers come from the ZO-Industrial product catalogue. Confirm specifications before ordering.
        </p>
      </section>
    }
  `,
})
export class AssistantWidgetComponent {
  private readonly rag = inject(RagService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isOpen = signal(false);
  readonly loading = this.rag.loading;
  readonly messages = this.rag.messages;

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.closeWidget());
  }

  openWidget(): void {
    this.isOpen.set(true);
    this.setPageLock(true);
  }

  closeWidget(): void {
    this.isOpen.set(false);
    this.setPageLock(false);
  }

  clearChat(): void {
    this.rag.clear();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) this.closeWidget();
  }

  private setPageLock(locked: boolean): void {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = locked ? 'hidden' : '';
  }
}
