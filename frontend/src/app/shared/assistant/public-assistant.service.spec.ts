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
  });
});
