import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ASSISTANT_QUICK_PROMPTS,
  PublicAssistantService
} from '../../assistant/public-assistant.service';
import { LoaderComponent } from '../loader/loader.component';
import { MarkdownContentComponent } from '../markdown-content/markdown-content.component';

@Component({
  selector: 'app-assistant-widget',
  standalone: true,
  imports: [FormsModule, LoaderComponent, MarkdownContentComponent],
  templateUrl: './assistant-widget.component.html',
  styleUrl: './assistant-widget.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssistantWidgetComponent {
  protected readonly assistant = inject(PublicAssistantService);
  private readonly router = inject(Router);

  protected readonly quickPrompts = ASSISTANT_QUICK_PROMPTS;
  protected readonly maxInputLength = 600;
  protected readonly isOpen = signal(false);
  protected readonly draft = signal('');

  private readonly messagesContainer = viewChild<ElementRef<HTMLElement>>('messagesContainer');
  private readonly messageInput = viewChild<ElementRef<HTMLTextAreaElement>>('messageInput');

  constructor() {
    effect(() => {
      const count = this.assistant.messages().length;
      const sending = this.assistant.isSending();
      if (this.isOpen() && (count > 0 || sending)) {
        queueMicrotask(() => this.scrollToBottom());
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }

  protected toggleOpen(): void {
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      queueMicrotask(() => {
        this.scrollToBottom();
        this.messageInput()?.nativeElement.focus();
      });
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  protected onDraftChange(value: string): void {
    this.draft.set(value);
    if (this.assistant.errorMessage()) {
      this.assistant.clearError();
    }
  }

  protected async sendDraft(): Promise<void> {
    const text = this.draft().trim();
    if (!text || this.assistant.isSending() || this.assistant.hasReachedLimit()) {
      return;
    }

    this.draft.set('');
    const sent = await this.assistant.sendMessage(text, this.router.url);
    if (!sent) {
      this.draft.set(text);
    }
  }

  protected async sendQuickPrompt(prompt: string): Promise<void> {
    if (this.assistant.isSending() || this.assistant.hasReachedLimit()) {
      return;
    }

    await this.assistant.sendMessage(prompt, this.router.url);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void this.sendDraft();
    }
  }

  protected startNewConversation(): void {
    this.assistant.resetConversation();
    this.draft.set('');
    queueMicrotask(() => this.messageInput()?.nativeElement.focus());
  }

  private scrollToBottom(): void {
    const el = this.messagesContainer()?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }
}
