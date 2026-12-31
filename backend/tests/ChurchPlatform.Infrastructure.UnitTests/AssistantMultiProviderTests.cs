using System.Net;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Infrastructure.Assistant;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.UnitTests;

public sealed class AssistantMultiProviderTests
{
    private static readonly IReadOnlyList<AssistantPromptMessage> SampleMessages =
    [
        new("system", "Eres el asistente virtual de IBSS."),
        new("user", "Me siento ansioso hoy.")
    ];

    [Fact]
    public void FailoverClient_WhenNoProviderConfigured_ShouldReportNotConfigured()
    {
        var groq = new FakeChatProvider(AssistantProviderNames.Groq, isConfigured: false);
        var gemini = new FakeChatProvider(AssistantProviderNames.Gemini, isConfigured: false);
        var cloudflare = new FakeChatProvider(AssistantProviderNames.Cloudflare, isConfigured: false);

        var client = CreateFailoverClient([groq, gemini, cloudflare]);

        Assert.False(client.IsConfigured);
    }

    [Fact]
    public async Task CompleteAsync_ShouldSkipUnconfiguredAndFailoverAcrossConfiguredProviders()
    {
        var groq = new FakeChatProvider(
            AssistantProviderNames.Groq,
            isConfigured: true,
            completeHandler: _ => AssistantProviderResponse.Failure(AssistantProviderFailureReason.RateLimited));

        var gemini = new FakeChatProvider(
            AssistantProviderNames.Gemini,
            isConfigured: false);

        var cloudflare = new FakeChatProvider(
            AssistantProviderNames.Cloudflare,
            isConfigured: true,
            completeHandler: _ => AssistantProviderResponse.Success(
                new AssistantCompletionResult("Paz y ánimo en Cristo.", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", 10, 20, 120)));

        var client = CreateFailoverClient([groq, gemini, cloudflare]);

        var result = await client.CompleteAsync(SampleMessages);

        Assert.True(result.IsSuccess);
        Assert.Equal("Paz y ánimo en Cristo.", result.Completion!.Content);
        Assert.Equal(1, groq.CompleteCalls);
        Assert.Equal(0, gemini.CompleteCalls);
        Assert.Equal(1, cloudflare.CompleteCalls);
    }

    [Fact]
    public async Task CompleteAsync_ShouldRespectCustomProviderOrder()
    {
        var groq = new FakeChatProvider(
            AssistantProviderNames.Groq,
            isConfigured: true,
            completeHandler: _ => AssistantProviderResponse.Success(
                new AssistantCompletionResult("Desde Groq", "openai/gpt-oss-20b", 10, 10, 50)));

        var gemini = new FakeChatProvider(
            AssistantProviderNames.Gemini,
            isConfigured: true,
            completeHandler: _ => AssistantProviderResponse.Success(
                new AssistantCompletionResult("Desde Gemini", "gemini-3.5-flash-lite", 10, 10, 80)));

        var client = CreateFailoverClient([groq, gemini], [AssistantProviderNames.Gemini, AssistantProviderNames.Groq]);

        var result = await client.CompleteAsync(SampleMessages);

        Assert.True(result.IsSuccess);
        Assert.Equal("Desde Gemini", result.Completion!.Content);
        Assert.Equal(1, gemini.CompleteCalls);
        Assert.Equal(0, groq.CompleteCalls);
    }

    [Fact]
    public async Task StreamCompleteAsync_WhenPrimaryFailsBeforeFirstToken_ShouldFailoverTransparently()
    {
        var groq = new FakeChatProvider(
            AssistantProviderNames.Groq,
            isConfigured: true,
            streamChunks: [new AssistantStreamChunk(null, FailureReason: AssistantProviderFailureReason.RateLimited)]);

        var gemini = new FakeChatProvider(
            AssistantProviderNames.Gemini,
            isConfigured: true,
            streamChunks:
            [
                new AssistantStreamChunk("Hola, "),
                new AssistantStreamChunk("¿cómo te llamas?"),
                new AssistantStreamChunk(null, Model: "gemini-3.5-flash-lite", PromptTokens: 12, CompletionTokens: 8, LatencyMs: 95)
            ]);

        var client = CreateFailoverClient([groq, gemini]);

        var chunks = new List<AssistantStreamChunk>();
        await foreach (var chunk in client.StreamCompleteAsync(SampleMessages))
        {
            chunks.Add(chunk);
        }

        Assert.DoesNotContain(chunks, c => c.FailureReason is not null);
        var text = string.Concat(chunks.Where(c => c.DeltaText is not null).Select(c => c.DeltaText));
        Assert.Equal("Hola, ¿cómo te llamas?", text);
        Assert.Equal("gemini-3.5-flash-lite", chunks[^1].Model);
        Assert.Equal(1, groq.StreamCalls);
        Assert.Equal(1, gemini.StreamCalls);
    }

    [Fact]
    public async Task StreamCompleteAsync_WhenPrimaryFailsMidStream_ShouldNotSwitchProvider()
    {
        var groq = new FakeChatProvider(
            AssistantProviderNames.Groq,
            isConfigured: true,
            streamChunks:
            [
                new AssistantStreamChunk("Texto parcial "),
                new AssistantStreamChunk(null, FailureReason: AssistantProviderFailureReason.Timeout)
            ]);

        var gemini = new FakeChatProvider(
            AssistantProviderNames.Gemini,
            isConfigured: true,
            streamChunks: [new AssistantStreamChunk("Respuesta alternativa")]);

        var client = CreateFailoverClient([groq, gemini]);

        var chunks = new List<AssistantStreamChunk>();
        await foreach (var chunk in client.StreamCompleteAsync(SampleMessages))
        {
            chunks.Add(chunk);
        }

        Assert.Equal(2, chunks.Count);
        Assert.Equal("Texto parcial ", chunks[0].DeltaText);
        Assert.Equal(AssistantProviderFailureReason.Timeout, chunks[1].FailureReason);
        Assert.Equal(0, gemini.StreamCalls);
    }

    [Fact]
    public async Task OpenAiTransport_ShouldSerializeGeminiAndCloudflarePayloadsCorrectlyAndFailoverModels()
    {
        var capturedBodies = new List<string>();
        var callCount = 0;

        var handler = new StubHttpMessageHandler(async (request, ct) =>
        {
            var body = await request.Content!.ReadAsStringAsync(ct);
            capturedBodies.Add(body);
            callCount++;

            if (callCount == 1)
            {
                return new HttpResponseMessage(HttpStatusCode.TooManyRequests);
            }

            var responseJson = """
                {
                  "model": "gemini-3.5-flash",
                  "choices": [
                    { "message": { "content": "Dios está cerca de ti." } }
                  ],
                  "usage": { "prompt_tokens": 15, "completion_tokens": 9 }
                }
                """;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(responseJson, Encoding.UTF8, "application/json")
            };
        });

        var transport = new OpenAiCompatibleChatTransport(
            new StubHttpClientFactory(handler, "https://generativelanguage.googleapis.com/v1beta/openai/"),
            NullLogger<OpenAiCompatibleChatTransport>.Instance);

        var geminiConfig = new OpenAiCompatibleProviderConfig(
            ProviderName: AssistantProviderNames.Gemini,
            HttpClientName: GeminiChatProvider.HttpClientName,
            EndpointPath: "chat/completions",
            BearerToken: "test-gemini-key",
            Models: ["gemini-3.5-flash-lite", "gemini-3.5-flash"],
            MaxCompletionTokens: 600,
            Temperature: 0.3,
            UseLegacyMaxTokensField: false,
            ReasoningEffort: "minimal");

        var geminiResult = await transport.CompleteAsync(geminiConfig, SampleMessages);

        Assert.True(geminiResult.IsSuccess);
        Assert.Equal("gemini-3.5-flash", geminiResult.Completion!.Model);
        Assert.Equal(2, capturedBodies.Count);

        using (var doc = JsonDocument.Parse(capturedBodies[0]))
        {
            Assert.True(doc.RootElement.TryGetProperty("max_completion_tokens", out var mct));
            Assert.Equal(600, mct.GetInt32());
            Assert.False(doc.RootElement.TryGetProperty("max_tokens", out _));
            Assert.Equal("minimal", doc.RootElement.GetProperty("reasoning_effort").GetString());
        }

        // Verificar payload con UseLegacyMaxTokensField = true (Cloudflare Workers AI)
        var cfConfig = new OpenAiCompatibleProviderConfig(
            ProviderName: AssistantProviderNames.Cloudflare,
            HttpClientName: CloudflareAiChatProvider.HttpClientName,
            EndpointPath: "accounts/acc-123/ai/v1/chat/completions",
            BearerToken: "test-cf-token",
            Models: ["@cf/meta/llama-3.3-70b-instruct-fp8-fast"],
            MaxCompletionTokens: 500,
            Temperature: 0.3,
            UseLegacyMaxTokensField: true,
            ReasoningEffort: null);

        var cfResult = await transport.CompleteAsync(cfConfig, SampleMessages);
        Assert.True(cfResult.IsSuccess);

        using (var doc = JsonDocument.Parse(capturedBodies[^1]))
        {
            Assert.True(doc.RootElement.TryGetProperty("max_tokens", out var mt));
            Assert.Equal(500, mt.GetInt32());
            Assert.False(doc.RootElement.TryGetProperty("max_completion_tokens", out _));
            Assert.False(doc.RootElement.TryGetProperty("reasoning_effort", out _));
        }
    }

    [Fact]
    public async Task OpenAiTransport_StreamCompleteAsync_ShouldParseSseAndFailOnEmptyStream()
    {
        var ssePayload =
            "data: {\"model\":\"@cf/mistralai/mistral-small-3.1-24b-instruct\",\"choices\":[{\"delta\":{\"content\":\"Salmo \"}}]}\n\n" +
            "data: {\"choices\":[{\"delta\":{\"content\":23}}]}\n\n" +
            "data: {\"choices\":[{\"delta\":{\"content\":\":\"}}]}\n\n" +
            "data: {\"choices\":[{\"delta\":{\"content\":1}}]}\n\n" +
            "data: [DONE]\n\n";

        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(ssePayload, Encoding.UTF8, "text/event-stream")
        }));

        var transport = new OpenAiCompatibleChatTransport(
            new StubHttpClientFactory(handler, "https://api.groq.com/openai/v1/"),
            NullLogger<OpenAiCompatibleChatTransport>.Instance);

        var config = new OpenAiCompatibleProviderConfig(
            ProviderName: AssistantProviderNames.Groq,
            HttpClientName: GroqChatProvider.HttpClientName,
            EndpointPath: "chat/completions",
            BearerToken: "test-key",
            Models: ["openai/gpt-oss-20b"],
            MaxCompletionTokens: 600,
            Temperature: 0.3);

        var chunks = new List<AssistantStreamChunk>();
        await foreach (var chunk in transport.StreamCompleteAsync(config, SampleMessages))
        {
            chunks.Add(chunk);
        }

        Assert.DoesNotContain(chunks, c => c.FailureReason is not null);
        Assert.Equal("Salmo 23:1", string.Concat(chunks.Where(c => c.DeltaText is not null).Select(c => c.DeltaText)));
    }

    [Fact]
    public void CloudflareAiProvider_ShouldRequireBothAccountIdAndApiToken()
    {
        var transport = new OpenAiCompatibleChatTransport(
            new StubHttpClientFactory(new StubHttpMessageHandler((_, _) => throw new NotImplementedException()), "https://api.cloudflare.com/client/v4/"),
            NullLogger<OpenAiCompatibleChatTransport>.Instance);

        var missingAccount = new CloudflareAiChatProvider(
            transport,
            Options.Create(new CloudflareAiOptions { AccountId = "", ApiToken = "valid-token" }));

        var placeholderToken = new CloudflareAiChatProvider(
            transport,
            Options.Create(new CloudflareAiOptions { AccountId = "acc-123", ApiToken = "REPLACE_WITH_TOKEN" }));

        var valid = new CloudflareAiChatProvider(
            transport,
            Options.Create(new CloudflareAiOptions { AccountId = "acc-123", ApiToken = "valid-token" }));

        Assert.False(missingAccount.IsConfigured);
        Assert.False(placeholderToken.IsConfigured);
        Assert.True(valid.IsConfigured);
    }

    [Fact]
    public void AssistantProvidersOptions_ShouldDeduplicateAndFallbackToDefaultOrder()
    {
        var empty = new AssistantProvidersOptions { ProviderOrder = [] };
        Assert.Equal(["Groq", "Gemini", "Cloudflare", "DeepSeek"], empty.ResolveProviderOrder());

        var custom = new AssistantProvidersOptions { ProviderOrder = [" Gemini ", "groq", "GEMINI", ""] };
        Assert.Equal(["Gemini", "groq"], custom.ResolveProviderOrder());
    }

    [Fact]
    public void DeepSeekProvider_ShouldValidateApiKey()
    {
        var transport = new OpenAiCompatibleChatTransport(
            new StubHttpClientFactory(new StubHttpMessageHandler((_, _) => throw new NotImplementedException()), DeepSeekOptions.DefaultBaseUrl),
            NullLogger<OpenAiCompatibleChatTransport>.Instance);

        var missingKey = new DeepSeekChatProvider(
            transport,
            Options.Create(new DeepSeekOptions { ApiKey = "" }));

        var placeholderKey = new DeepSeekChatProvider(
            transport,
            Options.Create(new DeepSeekOptions { ApiKey = "REPLACE_WITH_DEEPSEEK_API_KEY" }));

        var valid = new DeepSeekChatProvider(
            transport,
            Options.Create(new DeepSeekOptions { ApiKey = "sk-deepseek-valid" }));

        Assert.False(missingKey.IsConfigured);
        Assert.False(placeholderKey.IsConfigured);
        Assert.True(valid.IsConfigured);
    }

    [Fact]
    public async Task OpenAiTransport_WhenUnauthorized_ShouldShortCircuitProviderModelsAndAllowProviderFailover()
    {
        var calls = 0;
        var handler = new StubHttpMessageHandler((_, _) =>
        {
            calls++;
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.Unauthorized));
        });

        var transport = new OpenAiCompatibleChatTransport(
            new StubHttpClientFactory(handler, "https://api.groq.com/openai/v1/"),
            NullLogger<OpenAiCompatibleChatTransport>.Instance);

        var groq = new GroqChatProvider(
            transport,
            Options.Create(new GroqOptions
            {
                ApiKey = "revoked-key",
                Model = "model-1",
                FallbackModels = ["model-2", "model-3"]
            }));

        var backup = new FakeChatProvider(
            AssistantProviderNames.Gemini,
            isConfigured: true,
            completeHandler: _ => AssistantProviderResponse.Success(
                new AssistantCompletionResult("Respaldo activo", "gemini-3.5-flash-lite", 5, 5, 40)));

        var client = CreateFailoverClient([groq, backup]);
        var result = await client.CompleteAsync(SampleMessages);

        Assert.True(result.IsSuccess);
        Assert.Equal("Respaldo activo", result.Completion!.Content);
        Assert.Equal(1, calls); // No desperdició llamadas en model-2 ni model-3 tras HTTP 401
        Assert.Equal(1, backup.CompleteCalls);
    }

    private static FailoverAssistantChatClient CreateFailoverClient(
        IEnumerable<IAssistantChatProvider> providers,
        string[]? order = null)
    {
        var opts = Options.Create(new AssistantProvidersOptions
        {
            ProviderOrder = order ?? [.. AssistantProvidersOptions.DefaultOrder]
        });

        return new FailoverAssistantChatClient(
            providers,
            opts,
            NullLogger<FailoverAssistantChatClient>.Instance);
    }

    private sealed class FakeChatProvider(
        string providerName,
        bool isConfigured,
        Func<IReadOnlyList<AssistantPromptMessage>, AssistantProviderResponse>? completeHandler = null,
        IReadOnlyList<AssistantStreamChunk>? streamChunks = null) : IAssistantChatProvider
    {
        public string ProviderName { get; } = providerName;
        public bool IsConfigured { get; } = isConfigured;
        public int CompleteCalls { get; private set; }
        public int StreamCalls { get; private set; }

        public Task<AssistantProviderResponse> CompleteAsync(
            IReadOnlyList<AssistantPromptMessage> messages,
            CancellationToken cancellationToken = default)
        {
            CompleteCalls++;
            var response = completeHandler is not null
                ? completeHandler(messages)
                : AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            return Task.FromResult(response);
        }

        public async IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
            IReadOnlyList<AssistantPromptMessage> messages,
            [EnumeratorCancellation] CancellationToken cancellationToken = default)
        {
            StreamCalls++;
            await Task.Yield();
            if (streamChunks is not null)
            {
                foreach (var chunk in streamChunks)
                {
                    yield return chunk;
                }
            }
        }
    }

    private sealed class StubHttpClientFactory(HttpMessageHandler handler, string baseUrl) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) =>
            new(handler, disposeHandler: false)
            {
                BaseAddress = new Uri(baseUrl)
            };
    }

    private sealed class StubHttpMessageHandler(
        Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> responder) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) =>
            responder(request, cancellationToken);
    }
}
