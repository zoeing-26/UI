import { Injectable, afterNextRender, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, finalize, takeUntil } from 'rxjs';
import { environment } from '../../environments/environment';
import { ChatMessage, RagAnswer } from './rag.models';

@Injectable({ providedIn: 'root' })
export class RagService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiBaseUrl}/v1/rag`;

  ask(question: string, topK = 4, previousQuestion = '', previousProductId?: number): Observable<RagAnswer> {
    return this.http.post<RagAnswer>(`${this.baseUrl}/ask/`, {
      question,
      top_k: topK,
      previous_question: previousQuestion,
      previous_product_id: previousProductId,
    });
  }

  private readonly storageKey = 'zoieng_rag_chat';
  private readonly cleared = new Subject<void>();
  private readonly chat = signal<ChatMessage[]>([]);
  private readonly pending = signal(false);

  readonly messages = this.chat.asReadonly();
  readonly loading = this.pending.asReadonly();

  constructor() {
    afterNextRender(() => {
      if (this.chat().length) return;
      try {
        const saved = JSON.parse(window.sessionStorage.getItem(this.storageKey) ?? '[]');
        if (Array.isArray(saved)) this.chat.set(saved);
      } catch {
        // The chat still works in memory when storage is unavailable.
      }
    });
  }

  send(question: string): void {
    if (this.pending()) return;
    const history = this.chat().slice().reverse();
    const lastAnswer = history.findIndex(message => !!message.products?.length);
    const previousQuestion = lastAnswer >= 0 ? history[lastAnswer + 1]?.text : undefined;
    const previousProducts = history[lastAnswer]?.products;
    const productUrl = previousProducts?.length === 1 ? previousProducts[0].url : '';
    const productId = /^\/material\/(\d+)$/.exec(productUrl)?.[1];
    this.append({ role: 'user', text: question });
    this.pending.set(true);

    this.ask(question, undefined, previousQuestion, productId ? Number(productId) : undefined).pipe(
      takeUntil(this.cleared),
      finalize(() => this.pending.set(false)),
    ).subscribe({
      next: (res) => this.append({
        role: 'assistant',
        products: res.products,
        text: res.products.length ? undefined : 'No matching products found.',
      }),
      error: (err: HttpErrorResponse) => this.append({
        role: 'assistant',
        text: this.errorText(err),
        error: true,
      }),
    });
  }

  clear(): void {
    this.cleared.next();
    this.chat.set([]);
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(this.storageKey);
    } catch {
      // The in-memory chat has already been cleared.
    }
  }

  private append(message: ChatMessage): void {
    this.chat.update(messages => [...messages, message]);
    try {
      window.sessionStorage.setItem(this.storageKey, JSON.stringify(this.chat()));
    } catch {
      // Keep the conversation in memory if storage is full or blocked.
    }
  }

  private errorText(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Cannot reach the server. Check your connection.';
    if (err.status === 400) return 'Please enter a longer question (at least 3 characters).';
    if (err.status === 502 && err.error?.code === 'invalid_selection') {
      return 'The assistant could not complete this answer. Please try again.';
    }
    if (err.status === 502) return 'The AI service could not process the request. Please try again.';
    return 'Something went wrong. Please try again.';
  }
}
