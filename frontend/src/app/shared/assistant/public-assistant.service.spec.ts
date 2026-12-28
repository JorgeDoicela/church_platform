import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PublicAssistantService } from './public-assistant.service';

describe('PublicAssistantService', () => {
  let service: PublicAssistantService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(PublicAssistantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sends a message and stores conversation id and assistant reply', async () => {
    const promise = service.sendMessage('¿Cuáles son los horarios?', '/visitanos');

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/public/assistant/chat`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      message: '¿Cuáles son los horarios?',
      conversationId: null,
      sourceRoute: '/visitanos'
    });

    req.flush({
      conversationId: 'conv-123',
      reply: 'Nuestros cultos dominicales son en la mañana.',
      respondedAtUtc: '2026-12-28T17:30:00Z',
      remainingMessages: 19
    });

    const result = await promise;
    expect(result).toBe(true);
    expect(service.conversationId()).toBe('conv-123');
    expect(service.messages().length).toBe(2);
    expect(service.messages()[0].role).toBe('user');
    expect(service.messages()[1].role).toBe('assistant');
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
