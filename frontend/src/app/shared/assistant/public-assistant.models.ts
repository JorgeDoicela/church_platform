export type AssistantMessageRole = 'user' | 'assistant';

export type AssistantFeedbackKind = 'rate_limited' | 'service_busy' | 'network' | 'validation';

export interface AssistantFeedbackState {
  readonly kind: AssistantFeedbackKind;
  readonly title: string;
  readonly message: string;
  readonly canRetry: boolean;
  readonly showQuickLinks: boolean;
}

export interface AssistantMessageItem {
  readonly id: string;
  readonly role: AssistantMessageRole;
  readonly content: string;
  readonly timestamp: string;
}

export interface SendAssistantMessageRequest {
  readonly message: string;
  readonly conversationId: string | null;
  readonly sourceRoute: string;
}

export interface AssistantChatResponseDto {
  readonly conversationId: string;
  readonly reply: string;
  readonly respondedAtUtc: string;
  readonly remainingMessages: number;
}
