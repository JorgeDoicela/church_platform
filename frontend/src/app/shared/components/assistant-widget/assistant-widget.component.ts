import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  viewChildren
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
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
  private readonly theme = inject(ThemeService);

  protected readonly quickPrompts = ASSISTANT_QUICK_PROMPTS;
  protected readonly maxInputLength = 600;
  protected readonly isOpen = signal(false);
  protected readonly draft = signal('');
  protected readonly brandLogoUrl = computed(() =>
    this.theme.theme() === 'dark' ? '/images/brand/logo-blanco.webp' : '/images/brand/logo.webp'
  );

  private readonly messagesContainer = viewChild<ElementRef<HTMLElement>>('messagesContainer');
  private readonly messageItems = viewChildren<ElementRef<HTMLElement>>('messageItem');
  private readonly messageInput = viewChild<ElementRef<HTMLTextAreaElement>>('messageInput');

  private lastScrolledMessageId: string | null = null;

  constructor() {
    effect(() => {
      const messages = this.assistant.messages();
      const awaitingFirst = this.assistant.isAwaitingFirstToken();
      if (!this.isOpen() || (messages.length === 0 && !awaitingFirst)) {
        return;
      }

      const lastMessage = messages[messages.length - 1];
      if (!lastMessage) {
        return;
      }

      if (lastMessage.id === this.lastScrolledMessageId) {
        return;
      }

      this.lastScrolledMessageId = lastMessage.id;
      requestAnimationFrame(() => {
        if (lastMessage.role === 'assistant') {
          this.scrollToLatestMessageStart();
        } else {
          this.scrollToBottom();
        }
      });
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
    if (!sent && !this.assistant.feedback()?.canRetry) {
      this.draft.set(text);
    }
  }

  protected async retryLast(): Promise<void> {
    if (this.assistant.isSending() || this.assistant.hasReachedLimit()) {
      return;
    }

    await this.assistant.retryLastMessage(this.router.url);
  }

  protected navigateFromFallback(path: string): void {
    this.isOpen.set(false);
    void this.router.navigateByUrl(path);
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

  protected onPanelWheel(event: WheelEvent): void {
    if (event.ctrlKey) {
      return;
    }

    const panel = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    if (!panel) {
      return;
    }

    let node: HTMLElement | null =
      event.target instanceof HTMLElement
        ? event.target
        : event.target instanceof Node
          ? event.target.parentElement
          : null;

    while (node && node !== panel) {
      const style = getComputedStyle(node);
      const canScrollY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight;
      const canScrollX =
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        node.scrollWidth > node.clientWidth;

      if (canScrollY && event.deltaY !== 0) {
        const atTop = node.scrollTop <= 0;
        const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
        if ((event.deltaY < 0 && !atTop) || (event.deltaY > 0 && !atBottom)) {
          return;
        }
      }

      if (canScrollX && event.deltaX !== 0) {
        const atLeft = node.scrollLeft <= 0;
        const atRight = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
        if ((event.deltaX < 0 && !atLeft) || (event.deltaX > 0 && !atRight)) {
          return;
        }
      }

      node = node.parentElement;
    }

    event.preventDefault();
  }

  private scrollToLatestMessageStart(): void {
    const container = this.messagesContainer()?.nativeElement;
    const items = this.messageItems();
    const latestEl = items[items.length - 1]?.nativeElement;
    if (!container || !latestEl) {
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const targetRect = latestEl.getBoundingClientRect();
    const topOffset = Math.max(0, container.scrollTop + (targetRect.top - containerRect.top) - 8);
    container.scrollTo({ top: topOffset, behavior: 'smooth' });
  }

  private scrollToBottom(): void {
    const el = this.messagesContainer()?.nativeElement;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }
}
