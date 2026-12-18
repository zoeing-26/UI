import {
  AfterViewChecked, Component, ElementRef, ViewChild, inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RagService } from './rag.service';

@Component({
  selector: 'app-rag-chat',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './rag-chat.component.html',
  styleUrl: './rag-chat.component.scss',
})
export class RagChatComponent implements AfterViewChecked {
  private rag = inject(RagService);

  @ViewChild('messagesEl') private messagesEl?: ElementRef<HTMLElement>;

  question = '';
  readonly loading = this.rag.loading;
  readonly messages = this.rag.messages;

  private lastScrollKey = '';

  suggestions = [
    'Which oil chiller models do you have?',
    'Do you have an SKF 6206 deep groove ball bearing?',
    'I need an 8mm pitch timing belt',
  ];

  send(text?: string) {
    const q = (text ?? this.question).trim();
    if (q.length < 3 || this.loading()) return;

    this.question = '';
    this.rag.send(q);
  }

  ngAfterViewChecked(): void {
    const el = this.messagesEl?.nativeElement;
    if (!el) return;
    const key = `${this.messages().length}:${this.loading()}`;
    if (key !== this.lastScrollKey) {
      this.lastScrollKey = key;
      el.scrollTop = el.scrollHeight;
    }
  }
}
