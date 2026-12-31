using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Assistant;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed record OpenAiCompatibleProviderConfig(
    string ProviderName,
    string HttpClientName,
    string EndpointPath,
    string BearerToken,
    IReadOnlyList<string> Models,
    int MaxCompletionTokens,
    double Temperature,
    bool UseLegacyMaxTokensField = false,
    string? ReasoningEffort = null);

public sealed class OpenAiCompatibleChatTransport(
    IHttpClientFactory httpClientFactory,
    ILogger<OpenAiCompatibleChatTransport> logger)
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public static bool IsValidSecret(string? value) =>
        !string.IsNullOrWhiteSpace(value) &&
        !value.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase);

    public async Task<AssistantProviderResponse> CompleteAsync(
        OpenAiCompatibleProviderConfig config,
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default)
    {
        if (!IsValidSecret(config.BearerToken) || config.Models.Count == 0)
        {
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.NotConfigured);
        }

        var maxTokens = Math.Clamp(config.MaxCompletionTokens, 64, 2048);
        var temperature = Math.Clamp(config.Temperature, 0.0, 1.0);
        var messagePayloads = messages.Select(m => new OpenAiMessagePayload(m.Role, m.Content)).ToList();

        var lastFailure = AssistantProviderFailureReason.UpstreamUnavailable;

        for (var i = 0; i < config.Models.Count; i++)
        {
            var model = config.Models[i];
            var hasFallback = i + 1 < config.Models.Count;
            var result = await TryCompleteWithModelAsync(
                config,
                model,
                messagePayloads,
                maxTokens,
                temperature,
                hasFallback,
                cancellationToken);

            if (result.IsSuccess)
            {
                if (i > 0)
                {
                    logger.LogInformation(
                        "{Provider} failover succeeded using fallback model {Model} (attempt {Attempt}/{Total}).",
                        config.ProviderName,
                        model,
                        i + 1,
                        config.Models.Count);
                }

                return result;
            }

            lastFailure = result.FailureReason ?? AssistantProviderFailureReason.UpstreamUnavailable;
            if (!hasFallback || !ShouldFailover(lastFailure))
            {
                return AssistantProviderResponse.Failure(lastFailure);
            }

            logger.LogWarning(
                "{Provider} model {FailedModel} failed with {Reason}; switching to fallback model {NextModel} ({NextAttempt}/{Total}).",
                config.ProviderName,
                model,
                lastFailure,
                config.Models[i + 1],
                i + 2,
                config.Models.Count);
        }

        return AssistantProviderResponse.Failure(lastFailure);
    }

    public async IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
        OpenAiCompatibleProviderConfig config,
        IReadOnlyList<AssistantPromptMessage> messages,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (!IsValidSecret(config.BearerToken) || config.Models.Count == 0)
        {
            yield return new AssistantStreamChunk(null, FailureReason: AssistantProviderFailureReason.NotConfigured);
            yield break;
        }

        var maxTokens = Math.Clamp(config.MaxCompletionTokens, 64, 2048);
        var temperature = Math.Clamp(config.Temperature, 0.0, 1.0);
        var messagePayloads = messages.Select(m => new OpenAiMessagePayload(m.Role, m.Content)).ToList();

        var stopwatch = Stopwatch.StartNew();
        HttpResponseMessage? response = null;
        var activeModel = config.Models[0];
        AssistantProviderFailureReason? connectFailure = null;

        for (var i = 0; i < config.Models.Count; i++)
        {
            var model = config.Models[i];
            var hasFallback = i + 1 < config.Models.Count;
            activeModel = model;
            connectFailure = null;

            var attempt = await TryOpenStreamAsync(
                config,
                model,
                messagePayloads,
                maxTokens,
                temperature,
                cancellationToken);

            if (attempt.Response is not null)
            {
                response = attempt.Response;
                if (i > 0)
                {
                    logger.LogInformation(
                        "{Provider} stream failover succeeded using fallback model {Model} (attempt {Attempt}/{Total}).",
                        config.ProviderName,
                        model,
                        i + 1,
                        config.Models.Count);
                }

                break;
            }

            connectFailure = attempt.FailureReason ?? AssistantProviderFailureReason.UpstreamUnavailable;
            if (!hasFallback || !ShouldFailover(connectFailure.Value))
            {
                break;
            }

            logger.LogWarning(
                "{Provider} stream model {FailedModel} failed with {Reason}; switching to fallback model {NextModel} ({NextAttempt}/{Total}).",
                config.ProviderName,
                model,
                connectFailure.Value,
                config.Models[i + 1],
                i + 2,
                config.Models.Count);
        }

        if (connectFailure is not null || response is null)
        {
            response?.Dispose();
            yield return new AssistantStreamChunk(
                null,
                FailureReason: connectFailure ?? AssistantProviderFailureReason.UpstreamUnavailable);
            yield break;
        }

        using (response)
        {
            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var reader = new StreamReader(stream, Encoding.UTF8);

            var resolvedModel = activeModel;
            int? promptTokens = null;
            int? completionTokens = null;
            var totalChars = 0;

            while (!cancellationToken.IsCancellationRequested)
            {
                string? line = null;
                AssistantProviderFailureReason? readFailure = null;

                try
                {
                    line = await reader.ReadLineAsync(cancellationToken);
                }
                catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
                {
                    readFailure = AssistantProviderFailureReason.Timeout;
                }
                catch (IOException ex)
                {
                    logger.LogWarning(
                        ex,
                        "{Provider} API stream interrupted for model {Model}.",
                        config.ProviderName,
                        activeModel);
                    readFailure = AssistantProviderFailureReason.UpstreamUnavailable;
                }

                if (readFailure is not null)
                {
                    yield return new AssistantStreamChunk(null, FailureReason: readFailure);
                    yield break;
                }

                if (line is null)
                {
                    break;
                }

                if (!line.StartsWith("data:", StringComparison.Ordinal))
                {
                    continue;
                }

                var data = line["data:".Length..].Trim();
                if (string.IsNullOrEmpty(data))
                {
                    continue;
                }

                if (string.Equals(data, "[DONE]", StringComparison.Ordinal))
                {
                    break;
                }

                string? deltaText = null;
                try
                {
                    using var doc = JsonDocument.Parse(data);
                    var root = doc.RootElement;

                    if (root.TryGetProperty("model", out var modelProp) && modelProp.ValueKind == JsonValueKind.String)
                    {
                        resolvedModel = modelProp.GetString() ?? resolvedModel;
                    }

                    if (root.TryGetProperty("usage", out var usageObj) && usageObj.ValueKind == JsonValueKind.Object)
                    {
                        if (usageObj.TryGetProperty("prompt_tokens", out var pt) && pt.TryGetInt32(out var ptVal))
                        {
                            promptTokens = ptVal;
                        }

                        if (usageObj.TryGetProperty("completion_tokens", out var ct) && ct.TryGetInt32(out var ctVal))
                        {
                            completionTokens = ctVal;
                        }
                    }

                    if (root.TryGetProperty("choices", out var choices) &&
                        choices.ValueKind == JsonValueKind.Array &&
                        choices.GetArrayLength() > 0 &&
                        choices[0].TryGetProperty("delta", out var delta) &&
                        delta.TryGetProperty("content", out var contentProp))
                    {
                        deltaText = ExtractJsonTextValue(contentProp);
                    }
                }
                catch (JsonException)
                {
                    continue;
                }

                if (!string.IsNullOrEmpty(deltaText))
                {
                    var remainingAllowance = AssistantConversation.MaxAssistantReplyLength - totalChars;
                    if (remainingAllowance <= 0)
                    {
                        break;
                    }

                    if (deltaText.Length > remainingAllowance)
                    {
                        deltaText = deltaText[..remainingAllowance];
                    }

                    totalChars += deltaText.Length;
                    yield return new AssistantStreamChunk(deltaText);
                }
            }

            if (totalChars == 0)
            {
                yield return new AssistantStreamChunk(
                    null,
                    FailureReason: AssistantProviderFailureReason.UpstreamUnavailable);
                yield break;
            }

            stopwatch.Stop();
            yield return new AssistantStreamChunk(
                DeltaText: null,
                Model: resolvedModel,
                PromptTokens: promptTokens,
                CompletionTokens: completionTokens,
                LatencyMs: (int)stopwatch.ElapsedMilliseconds);
        }
    }

    private async Task<AssistantProviderResponse> TryCompleteWithModelAsync(
        OpenAiCompatibleProviderConfig config,
        string model,
        IReadOnlyList<OpenAiMessagePayload> messagePayloads,
        int maxTokens,
        double temperature,
        bool hasFallback,
        CancellationToken cancellationToken)
    {
        var payload = BuildRequestPayload(config, model, messagePayloads, maxTokens, temperature, stream: null);
        var stopwatch = Stopwatch.StartNew();

        try
        {
            var client = httpClientFactory.CreateClient(config.HttpClientName);
            using var request = new HttpRequestMessage(HttpMethod.Post, config.EndpointPath)
            {
                Content = new StringContent(
                    JsonSerializer.Serialize(payload, SerializerOptions),
                    Encoding.UTF8,
                    "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.BearerToken.Trim());

            using var response = await client.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            stopwatch.Stop();

            if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
            {
                logger.LogError(
                    "{Provider} API rejected credentials with HTTP {StatusCode} for model {Model}; skipping remaining models for this provider.",
                    config.ProviderName,
                    (int)response.StatusCode,
                    model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.AuthenticationFailed);
            }

            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                logger.LogWarning(
                    "{Provider} API returned 429 TooManyRequests for model {Model}.",
                    config.ProviderName,
                    model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.RateLimited);
            }

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "{Provider} API returned HTTP {StatusCode} for model {Model} in {LatencyMs}ms (hasFallback={HasFallback}).",
                    config.ProviderName,
                    (int)response.StatusCode,
                    model,
                    stopwatch.ElapsedMilliseconds,
                    hasFallback);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            if (!doc.RootElement.TryGetProperty("choices", out var choices) ||
                choices.ValueKind != JsonValueKind.Array ||
                choices.GetArrayLength() == 0)
            {
                logger.LogWarning(
                    "{Provider} API returned empty choices array for model {Model}.",
                    config.ProviderName,
                    model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            var firstChoice = choices[0];
            if (!firstChoice.TryGetProperty("message", out var messageObj) ||
                !messageObj.TryGetProperty("content", out var contentProp) ||
                contentProp.ValueKind != JsonValueKind.String)
            {
                logger.LogWarning(
                    "{Provider} API response missing choices[0].message.content for model {Model}.",
                    config.ProviderName,
                    model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            var content = contentProp.GetString()?.Trim();
            if (string.IsNullOrWhiteSpace(content))
            {
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            if (content.Length > AssistantConversation.MaxAssistantReplyLength)
            {
                content = content[..AssistantConversation.MaxAssistantReplyLength].TrimEnd();
            }

            var resolvedModel = doc.RootElement.TryGetProperty("model", out var modelProp) &&
                                modelProp.ValueKind == JsonValueKind.String
                ? modelProp.GetString() ?? model
                : model;

            int? promptTokens = null;
            int? completionTokens = null;
            if (doc.RootElement.TryGetProperty("usage", out var usageObj) &&
                usageObj.ValueKind == JsonValueKind.Object)
            {
                if (usageObj.TryGetProperty("prompt_tokens", out var pt) && pt.TryGetInt32(out var ptVal))
                {
                    promptTokens = ptVal;
                }

                if (usageObj.TryGetProperty("completion_tokens", out var ct) && ct.TryGetInt32(out var ctVal))
                {
                    completionTokens = ctVal;
                }
            }

            return AssistantProviderResponse.Success(new AssistantCompletionResult(
                content,
                resolvedModel,
                promptTokens,
                completionTokens,
                (int)stopwatch.ElapsedMilliseconds));
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            stopwatch.Stop();
            logger.LogWarning(
                ex,
                "{Provider} API request timed out for model {Model} after {LatencyMs}ms.",
                config.ProviderName,
                model,
                stopwatch.ElapsedMilliseconds);
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.Timeout);
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException)
        {
            stopwatch.Stop();
            logger.LogWarning(
                ex,
                "{Provider} API request failed for model {Model} after {LatencyMs}ms.",
                config.ProviderName,
                model,
                stopwatch.ElapsedMilliseconds);
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
        }
    }

    private async Task<StreamOpenAttempt> TryOpenStreamAsync(
        OpenAiCompatibleProviderConfig config,
        string model,
        IReadOnlyList<OpenAiMessagePayload> messagePayloads,
        int maxTokens,
        double temperature,
        CancellationToken cancellationToken)
    {
        var payload = BuildRequestPayload(config, model, messagePayloads, maxTokens, temperature, stream: true);
        HttpResponseMessage? response = null;

        try
        {
            var client = httpClientFactory.CreateClient(config.HttpClientName);
            using var request = new HttpRequestMessage(HttpMethod.Post, config.EndpointPath)
            {
                Content = new StringContent(
                    JsonSerializer.Serialize(payload, SerializerOptions),
                    Encoding.UTF8,
                    "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.BearerToken.Trim());
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/event-stream"));

            response = await client.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
            {
                logger.LogError(
                    "{Provider} API stream rejected credentials with HTTP {StatusCode} for model {Model}; skipping remaining models for this provider.",
                    config.ProviderName,
                    (int)response.StatusCode,
                    model);
                response.Dispose();
                return new StreamOpenAttempt(null, AssistantProviderFailureReason.AuthenticationFailed);
            }

            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                logger.LogWarning(
                    "{Provider} API stream returned 429 TooManyRequests for model {Model}.",
                    config.ProviderName,
                    model);
                response.Dispose();
                return new StreamOpenAttempt(null, AssistantProviderFailureReason.RateLimited);
            }

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "{Provider} API stream returned HTTP {StatusCode} for model {Model}.",
                    config.ProviderName,
                    (int)response.StatusCode,
                    model);
                response.Dispose();
                return new StreamOpenAttempt(null, AssistantProviderFailureReason.UpstreamUnavailable);
            }

            return new StreamOpenAttempt(response, null);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            response?.Dispose();
            logger.LogWarning(
                ex,
                "{Provider} API stream timed out before headers for model {Model}.",
                config.ProviderName,
                model);
            return new StreamOpenAttempt(null, AssistantProviderFailureReason.Timeout);
        }
        catch (HttpRequestException ex)
        {
            response?.Dispose();
            logger.LogWarning(
                ex,
                "{Provider} API stream failed before headers for model {Model}.",
                config.ProviderName,
                model);
            return new StreamOpenAttempt(null, AssistantProviderFailureReason.UpstreamUnavailable);
        }
    }

    private static OpenAiChatCompletionRequest BuildRequestPayload(
        OpenAiCompatibleProviderConfig config,
        string model,
        IReadOnlyList<OpenAiMessagePayload> messagePayloads,
        int maxTokens,
        double temperature,
        bool? stream)
    {
        var reasoningEffort = string.IsNullOrWhiteSpace(config.ReasoningEffort)
            ? null
            : config.ReasoningEffort.Trim();

        return new OpenAiChatCompletionRequest(
            Model: model,
            Messages: messagePayloads,
            MaxCompletionTokens: config.UseLegacyMaxTokensField ? null : maxTokens,
            MaxTokens: config.UseLegacyMaxTokensField ? maxTokens : null,
            Temperature: temperature,
            ReasoningEffort: reasoningEffort,
            Stream: stream);
    }

    private static string? ExtractJsonTextValue(JsonElement prop) =>
        prop.ValueKind switch
        {
            JsonValueKind.String => prop.GetString(),
            JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False => prop.GetRawText(),
            _ => null
        };

    private static bool ShouldFailover(AssistantProviderFailureReason reason) =>
        reason is AssistantProviderFailureReason.RateLimited
            or AssistantProviderFailureReason.Timeout
            or AssistantProviderFailureReason.UpstreamUnavailable;

    private readonly record struct StreamOpenAttempt(
        HttpResponseMessage? Response,
        AssistantProviderFailureReason? FailureReason);

    private sealed record OpenAiChatCompletionRequest(
        [property: JsonPropertyName("model")] string Model,
        [property: JsonPropertyName("messages")] IReadOnlyList<OpenAiMessagePayload> Messages,
        [property: JsonPropertyName("max_completion_tokens")] int? MaxCompletionTokens,
        [property: JsonPropertyName("max_tokens")] int? MaxTokens,
        [property: JsonPropertyName("temperature")] double Temperature,
        [property: JsonPropertyName("reasoning_effort")] string? ReasoningEffort,
        [property: JsonPropertyName("stream")] bool? Stream);

    private sealed record OpenAiMessagePayload(
        [property: JsonPropertyName("role")] string Role,
        [property: JsonPropertyName("content")] string Content);
}
