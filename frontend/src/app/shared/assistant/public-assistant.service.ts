import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AssistantMessageItem,
  SendAssistantMessageRequest
} from './public-assistant.models';

export const ASSISTANT_QUICK_PROMPTS: readonly string[] = [
  'Horarios de reunión',
  'Cómo llegar a la iglesia',
  'Misión, visión y creencias',
  'Cómo donar u ofrendar'
];

interface SseDeltaPayload {
  readonly text?: string;
}

interface SseDonePayload {
  readonly conversationId?: string;
  readonly respondedAtUtc?: string;
  readonly remainingMessages?: number;
}

interface SseErrorPayload {
  readonly detail?: string;
}

@Injectable({ providedIn: 'root' })
export class PublicAssistantService {
  private readonly streamEndpoint = `${environment.apiBaseUrl}/public/assistant/chat/stream`;

  private readonly _conversationId = signal<string | null>(null);
  private readonly _messages = signal<readonly AssistantMessageItem[]>([]);
  private readonly _isSending = signal(false);
  private readonly _isAwaitingFirstToken = signal(false);
  private readonly _errorMessage = signal<string | null>(null);
  private readonly _remainingMessages = signal<number | null>(null);

  readonly conversationId = this._conversationId.asReadonly();
  readonly messages = this._messages.asReadonly();
  readonly isSending = this._isSending.asReadonly();
  readonly isAwaitingFirstToken = this._isAwaitingFirstToken.asReadonly();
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
    this._isAwaitingFirstToken.set(true);

    const userMsg: AssistantMessageItem = {
      id: this.createLocalId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString()
    };

    this._messages.update((items) => [...items, userMsg]);

    const payload: SendAssistantMessageRequest = {
      message: trimmed,
      conversationId: this._conversationId(),
      sourceRoute: sourceRoute || '/'
    };

    let assistantMsgId: string | null = null;
    let streamErrorDetail: string | null = null;

    try {
      const response = await fetch(this.streamEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const detail = await this.readErrorDetail(response);
        this.rollbackFailedTurn(userMsg.id, assistantMsgId);
        this._errorMessage.set(detail);
        return false;
      }

      if (!response.body) {
        this.rollbackFailedTurn(userMsg.id, assistantMsgId);
        this._errorMessage.set('No pudimos recibir la respuesta en este momento.');
        return false;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const parsed = this.parseSseEvent(rawEvent);
          if (!parsed) {
            continue;
          }

          if (parsed.event === 'delta') {
            const data = this.safeJsonParse<SseDeltaPayload>(parsed.data);
            const deltaText = data?.text;
            if (deltaText) {
              this._isAwaitingFirstToken.set(false);
              if (!assistantMsgId) {
                assistantMsgId = this.createLocalId();
                const initialReply: AssistantMessageItem = {
                  id: assistantMsgId,
                  role: 'assistant',
                  content: deltaText,
                  timestamp: new Date().toISOString()
                };
                this._messages.update((items) => [...items, initialReply]);
              } else {
                const targetId = assistantMsgId;
                this._messages.update((items) =>
                  items.map((item) =>
                    item.id === targetId
                      ? { ...item, content: item.content + deltaText }
                      : item
                  )
                );
              }
            }
          } else if (parsed.event === 'done') {
            const data = this.safeJsonParse<SseDonePayload>(parsed.data);
            if (data?.conversationId) {
              this._conversationId.set(data.conversationId);
            }
            if (typeof data?.remainingMessages === 'number') {
              this._remainingMessages.set(data.remainingMessages);
            }
          } else if (parsed.event === 'error') {
            const data = this.safeJsonParse<SseErrorPayload>(parsed.data);
            streamErrorDetail =
              data?.detail?.trim() || 'No pudimos completar la respuesta en este momento.';
          }
        }
      }

      if (streamErrorDetail) {
        if (!assistantMsgId) {
          this.rollbackFailedTurn(userMsg.id, null);
        }
        this._errorMessage.set(streamErrorDetail);
        return false;
      }

      if (!assistantMsgId) {
        this.rollbackFailedTurn(userMsg.id, null);
        this._errorMessage.set('No se recibió respuesta del asistente. Intenta nuevamente.');
        return false;
      }

      return true;
    } catch {
      this.rollbackFailedTurn(userMsg.id, assistantMsgId);
      this._errorMessage.set('No se pudo conectar con el servidor. Verifica tu conexión.');
      return false;
    } finally {
      this._isSending.set(false);
      this._isAwaitingFirstToken.set(false);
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

  private rollbackFailedTurn(userMsgId: string, assistantMsgId: string | null): void {
    this._messages.update((items) =>
      items.filter((m) => m.id !== userMsgId && m.id !== assistantMsgId)
    );
  }

  private parseSseEvent(raw: string): { event: string; data: string } | null {
    const lines = raw.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) {
      return null;
    }

    return { event: eventName, data: dataLines.join('\n') };
  }

  private safeJsonParse<T>(raw: string): T | null {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  private async readErrorDetail(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as { detail?: string };
      if (typeof body.detail === 'string' && body.detail.trim().length > 0) {
        return body.detail.trim();
      }
    } catch {
      // Fallback to status message below.
    }

    if (response.status === 429) {
      return 'Demasiadas solicitudes en poco tiempo. Espera un momento e intenta nuevamente.';
    }
    if (response.status === 503) {
      return 'El asistente no está disponible temporalmente. Intenta nuevamente en unos momentos.';
    }
    return 'No pudimos obtener una respuesta en este momento. Intenta nuevamente.';
  }

  private createLocalId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
