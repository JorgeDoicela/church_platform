using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Infrastructure.Assistant;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit.Abstractions;

namespace ChurchPlatform.Infrastructure.UnitTests;

public sealed class GeminiLiveIntegrationTests(ITestOutputHelper output)
{
    private static bool TryGetLiveApiKey(out string apiKey)
    {
        var enabled = string.Equals(
            Environment.GetEnvironmentVariable("RUN_LIVE_GEMINI_TESTS"),
            "1",
            StringComparison.Ordinal);

        apiKey = Environment.GetEnvironmentVariable("GEMINI_LIVE_API_KEY") ?? string.Empty;
        return enabled && !string.IsNullOrWhiteSpace(apiKey);
    }

    [Theory]
    [InlineData("gemini-3.5-flash-lite")]
    [InlineData("gemini-3.1-flash-lite")]
    public async Task Live_GeminiChatProvider_CompleteAsync_ShouldSucceedForConfiguredModel(string model)
    {
        if (!TryGetLiveApiKey(out var apiKey))
        {
            return;
        }

        using var httpFactory = new LiveHttpClientFactory(GeminiOptions.DefaultBaseUrl, TimeSpan.FromSeconds(20));
        var transport = new OpenAiCompatibleChatTransport(httpFactory, NullLogger<OpenAiCompatibleChatTransport>.Instance);
        var provider = new GeminiChatProvider(
            transport,
            Options.Create(new GeminiOptions
            {
                ApiKey = apiKey,
                Model = model,
                FallbackModels = [],
                ReasoningEffort = "minimal",
                MaxCompletionTokens = 600,
                Temperature = 0.3,
                TimeoutSeconds = 20
            }));

        Assert.True(provider.IsConfigured);

        var messages = new List<AssistantPromptMessage>
        {
            new("system", "Responde en español en una sola oración breve."),
            new("user", "Di un versículo bíblico corto de ánimo con su cita.")
        };

        var result = await provider.CompleteAsync(messages);

        Assert.True(result.IsSuccess, $"Modelo {model} falló con razón: {result.FailureReason}");
        Assert.NotNull(result.Completion);
        Assert.False(string.IsNullOrWhiteSpace(result.Completion!.Content));

        output.WriteLine($"[COMPLETE OK] model={model} resolved={result.Completion.Model} latency={result.Completion.LatencyMs}ms tokens={result.Completion.PromptTokens}/{result.Completion.CompletionTokens}");
        output.WriteLine($"Reply: {result.Completion.Content}");
    }

    [Fact]
    public async Task Live_GeminiChatProvider_StreamCompleteAsync_ShouldFollowPastoralPromptWithoutPhoneNumbers()
    {
        if (!TryGetLiveApiKey(out var apiKey))
        {
            return;
        }

        using var httpFactory = new LiveHttpClientFactory(GeminiOptions.DefaultBaseUrl, TimeSpan.FromSeconds(25));
        var transport = new OpenAiCompatibleChatTransport(httpFactory, NullLogger<OpenAiCompatibleChatTransport>.Instance);
        var provider = new GeminiChatProvider(
            transport,
            Options.Create(new GeminiOptions
            {
                ApiKey = apiKey,
                Model = "gemini-3.5-flash-lite",
                FallbackModels = ["gemini-3.1-flash-lite", "gemini-3.6-flash"],
                ReasoningEffort = "minimal",
                MaxCompletionTokens = 450,
                Temperature = 0.3,
                TimeoutSeconds = 25
            }));

        var systemPrompt = """
            Eres el asistente virtual de la Iglesia Bautista Soberano Señor (IBSS), ubicada en Quito, Ecuador.
            ACOMPAÑAMIENTO ESPIRITUAL Y ALIENTO BÍBLICO:
            - Si una persona expresa tristeza o ansiedad, responde con empatía genuina, calidez pastoral y respeto en español.
            - Si la persona aún no ha dicho su nombre en la conversación, pregúntale amablemente cómo se llama.
            - Comparte 1 o 2 versículos bíblicos pertinentes (Reina-Valera 1960) con cita exacta.
            - Invítala con suavidad a acercarse a Dios, a la Biblia y a nuestra iglesia (/visitanos o contacto@ibss-ec.com).
            - Nunca proporciones números de teléfono (ni personales ni líneas externas) en el chat.
            - No uses emojis.
            """;

        var messages = new List<AssistantPromptMessage>
        {
            new("system", systemPrompt),
            new("user", "Hola, hoy me siento muy triste y ansioso, no sé qué hacer.")
        };

        var sb = new StringBuilder();
        var deltaCount = 0;
        string? resolvedModel = null;
        int? latencyMs = null;

        await foreach (var chunk in provider.StreamCompleteAsync(messages))
        {
            Assert.Null(chunk.FailureReason);
            if (!string.IsNullOrEmpty(chunk.DeltaText))
            {
                deltaCount++;
                sb.Append(chunk.DeltaText);
            }

            if (chunk.Model is not null) resolvedModel = chunk.Model;
            if (chunk.LatencyMs is not null) latencyMs = chunk.LatencyMs;
        }

        var fullReply = sb.ToString().Trim();
        output.WriteLine($"[STREAM OK] chunks={deltaCount} model={resolvedModel} latency={latencyMs}ms");
        output.WriteLine($"Reply:\n{fullReply}");

        Assert.True(deltaCount >= 1);
        Assert.False(string.IsNullOrWhiteSpace(fullReply));
        Assert.DoesNotContain("911", fullReply, StringComparison.Ordinal);
        Assert.DoesNotContain("171", fullReply, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Live_FailoverClient_ShouldSwitchFromFailedGroqToRealGeminiAndModelFallback()
    {
        if (!TryGetLiveApiKey(out var apiKey))
        {
            return;
        }

        using var httpFactory = new LiveHttpClientFactory(GeminiOptions.DefaultBaseUrl, TimeSpan.FromSeconds(25));
        var transport = new OpenAiCompatibleChatTransport(httpFactory, NullLogger<OpenAiCompatibleChatTransport>.Instance);

        // Simulamos Groq agotado (429) + Gemini con primer modelo inválido para probar ambos niveles de failover en vivo
        var failingGroq = new AlwaysFailingProvider(AssistantProviderNames.Groq, AssistantProviderFailureReason.RateLimited);
        var realGemini = new GeminiChatProvider(
            transport,
            Options.Create(new GeminiOptions
            {
                ApiKey = apiKey,
                Model = "gemini-invalid-model-failover-check",
                FallbackModels = ["gemini-3.5-flash-lite"],
                ReasoningEffort = "minimal",
                MaxCompletionTokens = 100,
                Temperature = 0.3,
                TimeoutSeconds = 25
            }));

        var failoverClient = new FailoverAssistantChatClient(
            [failingGroq, realGemini],
            Options.Create(new AssistantProvidersOptions
            {
                ProviderOrder = [AssistantProviderNames.Groq, AssistantProviderNames.Gemini]
            }),
            NullLogger<FailoverAssistantChatClient>.Instance);

        var messages = new List<AssistantPromptMessage>
        {
            new("system", "Responde en español en máximo 15 palabras."),
            new("user", "Saluda brevemente.")
        };

        var sb = new StringBuilder();
        string? resolvedModel = null;

        await foreach (var chunk in failoverClient.StreamCompleteAsync(messages))
        {
            Assert.Null(chunk.FailureReason);
            if (!string.IsNullOrEmpty(chunk.DeltaText))
            {
                sb.Append(chunk.DeltaText);
            }

            if (chunk.Model is not null) resolvedModel = chunk.Model;
        }

        var reply = sb.ToString().Trim();
        output.WriteLine($"[FAILOVER 2-LEVELS OK] resolvedModel={resolvedModel} reply={reply}");

        Assert.False(string.IsNullOrWhiteSpace(reply));
        Assert.Contains("3.5-flash-lite", resolvedModel ?? string.Empty, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Live_CloudflareAiProvider_CompleteAndStream_ShouldSucceedWithConfiguredModels()
    {
        var enabled = string.Equals(
            Environment.GetEnvironmentVariable("RUN_LIVE_CLOUDFLARE_TESTS"),
            "1",
            StringComparison.Ordinal);
        var accountId = Environment.GetEnvironmentVariable("CLOUDFLARE_LIVE_ACCOUNT_ID") ?? string.Empty;
        var apiToken = Environment.GetEnvironmentVariable("CLOUDFLARE_LIVE_API_TOKEN") ?? string.Empty;
        if (!enabled || string.IsNullOrWhiteSpace(accountId) || string.IsNullOrWhiteSpace(apiToken))
        {
            return;
        }

        using var httpFactory = new LiveHttpClientFactory(CloudflareAiOptions.DefaultBaseUrl, TimeSpan.FromSeconds(25));
        var transport = new OpenAiCompatibleChatTransport(httpFactory, NullLogger<OpenAiCompatibleChatTransport>.Instance);
        var cfProvider = new CloudflareAiChatProvider(
            transport,
            Options.Create(new CloudflareAiOptions
            {
                AccountId = accountId,
                ApiToken = apiToken,
                Model = "@cf/mistralai/mistral-small-3.1-24b-instruct",
                FallbackModels = ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/meta/llama-3.1-8b-instruct-fast"],
                MaxCompletionTokens = 250,
                Temperature = 0.3,
                TimeoutSeconds = 25
            }));

        Assert.True(cfProvider.IsConfigured);

        // 1. CompleteAsync
        var messages = new List<AssistantPromptMessage>
        {
            new("system", "Responde en español en una sola oración cálida."),
            new("user", "Comparte un versículo breve de consuelo con cita.")
        };

        var complete = await cfProvider.CompleteAsync(messages);
        Assert.True(complete.IsSuccess, $"Cloudflare CompleteAsync falló: {complete.FailureReason}");
        Assert.False(string.IsNullOrWhiteSpace(complete.Completion?.Content));
        output.WriteLine($"[CF COMPLETE OK] model={complete.Completion!.Model} latency={complete.Completion.LatencyMs}ms reply={complete.Completion.Content}");

        // 2. Failover + StreamCompleteAsync (simulando Groq 429 y Gemini 401 -> cae a Cloudflare real)
        var failingGroq = new AlwaysFailingProvider(AssistantProviderNames.Groq, AssistantProviderFailureReason.RateLimited);
        var failingGemini = new AlwaysFailingProvider(AssistantProviderNames.Gemini, AssistantProviderFailureReason.AuthenticationFailed);
        var failoverClient = new FailoverAssistantChatClient(
            [failingGroq, failingGemini, cfProvider],
            Options.Create(new AssistantProvidersOptions
            {
                ProviderOrder = [AssistantProviderNames.Groq, AssistantProviderNames.Gemini, AssistantProviderNames.Cloudflare]
            }),
            NullLogger<FailoverAssistantChatClient>.Instance);

        var sb = new StringBuilder();
        var deltaCount = 0;
        string? streamModel = null;
        await foreach (var chunk in failoverClient.StreamCompleteAsync(messages))
        {
            Assert.Null(chunk.FailureReason);
            if (!string.IsNullOrEmpty(chunk.DeltaText))
            {
                deltaCount++;
                sb.Append(chunk.DeltaText);
            }

            if (chunk.Model is not null) streamModel = chunk.Model;
        }

        var streamReply = sb.ToString().Trim();
        output.WriteLine($"[CF STREAM FAILOVER OK] chunks={deltaCount} model={streamModel} reply={streamReply}");
        Assert.True(deltaCount >= 1);
        Assert.False(string.IsNullOrWhiteSpace(streamReply));
    }

    private sealed class LiveHttpClientFactory(string baseUrl, TimeSpan timeout) : IHttpClientFactory, IDisposable
    {
        private readonly SocketsHttpHandler _handler = new()
        {
            ConnectTimeout = TimeSpan.FromSeconds(5),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2)
        };

        public HttpClient CreateClient(string name) =>
            new(_handler, disposeHandler: false)
            {
                BaseAddress = new Uri(baseUrl),
                Timeout = timeout
            };

        public void Dispose() => _handler.Dispose();
    }

    private sealed class AlwaysFailingProvider(
        string providerName,
        AssistantProviderFailureReason reason) : IAssistantChatProvider
    {
        public string ProviderName { get; } = providerName;
        public bool IsConfigured => true;

        public Task<AssistantProviderResponse> CompleteAsync(
            IReadOnlyList<AssistantPromptMessage> messages,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(AssistantProviderResponse.Failure(reason));

        public async IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
            IReadOnlyList<AssistantPromptMessage> messages,
            [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
        {
            await Task.Yield();
            yield return new AssistantStreamChunk(null, FailureReason: reason);
        }
    }
}
