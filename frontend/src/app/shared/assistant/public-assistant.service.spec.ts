import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { PublicAssistantService } from './public-assistant.service';

function createSseResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    }
  });

  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream' }
  });
}

describe('PublicAssistantService', () => {
  let service: PublicAssistantService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PublicAssistantService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('streams incremental deltas and stores final conversation metadata', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      createSseResponse([
        'event: delta\ndata: {"text":"Hola, "}\n\n',
        'event: delta\ndata: {"text":"nuestros cultos son los domingos."}\n\n',
        'event: done\ndata: {"conversationId":"conv-123","respondedAtUtc":"2026-12-28T19:10:00Z","remainingMessages":19}\n\n'
      ])
    );

    const ok = await service.sendMessage('¿Cuáles son los horarios?', '/visitanos');

    expect(ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      `${environment.apiBaseUrl}/public/assistant/chat/stream`,
      expect.objectContaining({ method: 'POST' })
    );
    expect(service.conversationId()).toBe('conv-123');
    expect(service.messages().length).toBe(2);
    expect(service.messages()[0].role).toBe('user');
    expect(service.messages()[1].role).toBe('assistant');
    expect(service.messages()[1].content).toBe('Hola, nuestros cultos son los domingos.');
    expect(service.remainingMessages()).toBe(19);
    expect(service.hasReachedLimit()).toBe(false);
  });

  it('resets state cleanly on resetConversation', () => {
    service.resetConversation();
    expect(service.conversationId()).toBeNull();
    expect(service.messages().length).toBe(0);
    expect(service.errorMessage()).toBeNull();
    expect(service.feedback()).toBeNull();
  });

  it('maps HTTP 429 to a friendly rate_limited fallback with quick links', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const ok = await service.sendMessage('¿Dónde quedan?', '/');

    expect(ok).toBe(false);
    expect(service.messages().length).toBe(0);
    expect(service.feedback()?.kind).toBe('rate_limited');
    expect(service.feedback()?.showQuickLinks).toBe(true);
    expect(service.feedback()?.canRetry).toBe(false);
  });

  it('maps SSE provider error to service_busy and supports retryLastMessage', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        createSseResponse([
          'event: error\ndata: {"code":"Assistant.ProviderUnavailable","detail":"Busy"}\n\n'
        ])
      )
      .mockResolvedValueOnce(
        createSseResponse([
          'event: delta\ndata: {"text":"Estamos en Quito."}\n\n',
          'event: done\ndata: {"conversationId":"conv-retry","respondedAtUtc":"2026-12-30T07:00:00Z","remainingMessages":19}\n\n'
        ])
      );

    const firstOk = await service.sendMessage('¿Dónde están ubicados?', '/visitanos');
    expect(firstOk).toBe(false);
    expect(service.feedback()?.kind).toBe('service_busy');
    expect(service.feedback()?.canRetry).toBe(true);

    const retryOk = await service.retryLastMessage('/visitanos');
    expect(retryOk).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(service.feedback()).toBeNull();
    expect(service.messages().length).toBe(2);
    expect(service.messages()[1].content).toBe('Estamos en Quito.');
  });
});
