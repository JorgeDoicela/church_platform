import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProblemDetailsError } from '../../core/auth/auth.models';
import {
  AssistantChatResponseDto,
  AssistantMessageItem,
  SendAssistantMessageRequest
} from './public-assistant.models';

export const ASSISTANT_QUICK_PROMPTS: readonly string[] = [
  '¿Cuáles son los horarios de reunión?',
  '¿Cómo llego a la iglesia?',
  '¿Qué debo saber para mi primera visita?',
  '¿Hay transmisión en vivo hoy?'
];

@Injectable({ providedIn: 'root' })
export class PublicAssistantService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/public/assistant/chat`;

  private readonly _conversationId = signal<string | null>(null);
  private readonly _messages = signal<readonly AssistantMessageItem[]>([]);
  private readonly _isSending = signal(false);
  private readonly _errorMessage = signal<string | null>(null);
  private readonly _remainingMessages = signal<number | null>(null);

  readonly conversationId = this._conversationId.asReadonly();
  readonly messages = this._messages.asReadonly();
  readonly isSending = this._isSending.asReadonly();
  readonly errorMessage = this._errorMessage.asReadonly();
  readonly remainingMessages = this._remainingMessages.asReadonly();
  readonly hasReachedLimit = computed(() => this._remainingMessages() === 0);

  async sendMessage(rawMessage: string, sourceRoute: string): Promise<boolean> {
    const trimmed = rawMessage.trim();
    if (!trimmed || this._isSending() || this.hasReachedLimit()) {
      return false;
    }

    this._errorMessage.set(null);
    this._isSending.set(true);

    const optimisticUserMsg: AssistantMessageItem = {
      id: this.createLocalId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString()
    };

    this._messages.update((items) => [...items, optimisticUserMsg]);

    const payload: SendAssistantMessageRequest = {
      message: trimmed,
      conversationId: this._conversationId(),
      sourceRoute: sourceRoute || '/'
    };

    try {
      const response = await firstValueFrom(
        this.http.post<AssistantChatResponseDto>(this.endpoint, payload)
      );

      this._conversationId.set(response.conversationId);
      this._remainingMessages.set(response.remainingMessages);

      const replyItem: AssistantMessageItem = {
        id: this.createLocalId(),
        role: 'assistant',
        content: response.reply,
        timestamp: response.respondedAtUtc
      };

      this._messages.update((items) => [...items, replyItem]);
      return true;
    } catch (err: unknown) {
      this._messages.update((items) => items.filter((m) => m.id !== optimisticUserMsg.id));
      this._errorMessage.set(this.extractErrorMessage(err));
      return false;
    } finally {
      this._isSending.set(false);
    }
  }

  resetConversation(): void {
    this._conversationId.set(null);
    this._messages.set([]);
    this._errorMessage.set(null);
    this._remainingMessages.set(null);
  }

  clearError(): void {
    this._errorMessage.set(null);
  }

  private extractErrorMessage(err: unknown): string {
    if (this.isProblemDetailsError(err) && err.detail.trim().length > 0) {
      return err.detail;
    }
    if (err instanceof Error && err.message.trim().length > 0) {
      return err.message;
    }
    return 'No pudimos obtener una respuesta en este momento. Intenta nuevamente.';
  }

  private isProblemDetailsError(value: unknown): value is ProblemDetailsError {
    return (
      typeof value === 'object' &&
      value !== null &&
      'detail' in value &&
      typeof (value as { detail: unknown }).detail === 'string'
    );
  }

  private createLocalId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
