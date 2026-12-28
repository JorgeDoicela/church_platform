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
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class GroqChatClient(
    IHttpClientFactory httpClientFactory,
    IOptions<GroqOptions> options,
    ILogger<GroqChatClient> logger) : IAssistantChatClient
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly GroqOptions _options = options.Value;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_options.ApiKey) &&
        !_options.ApiKey.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase);

    public async Task<AssistantProviderResponse> CompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.NotConfigured);
        }

        var model = string.IsNullOrWhiteSpace(_options.Model) ? "openai/gpt-oss-20b" : _options.Model.Trim();
        var maxTokens = Math.Clamp(_options.MaxCompletionTokens, 64, 2048);
        var temperature = Math.Clamp(_options.Temperature, 0.0, 1.0);

        var payload = new GroqChatCompletionRequest(
            model,
            messages.Select(m => new GroqMessagePayload(m.Role, m.Content)).ToList(),
            maxTokens,
            temperature);

        var stopwatch = Stopwatch.StartNew();

        try
        {
            var client = httpClientFactory.CreateClient("GroqApi");
            using var request = new HttpRequestMessage(HttpMethod.Post, "chat/completions")
            {
                Content = new StringContent(
                    JsonSerializer.Serialize(payload, SerializerOptions),
                    Encoding.UTF8,
                    "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey.Trim());

            using var response = await client.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            stopwatch.Stop();

            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                logger.LogWarning("Groq API returned 429 TooManyRequests for model {Model}.", model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.RateLimited);
            }

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "Groq API returned HTTP {StatusCode} for model {Model} in {LatencyMs}ms.",
                    (int)response.StatusCode,
                    model,
                    stopwatch.ElapsedMilliseconds);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            if (!doc.RootElement.TryGetProperty("choices", out var choices) ||
                choices.ValueKind != JsonValueKind.Array ||
                choices.GetArrayLength() == 0)
            {
                logger.LogWarning("Groq API returned empty choices array for model {Model}.", model);
                return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
            }

            var firstChoice = choices[0];
            if (!firstChoice.TryGetProperty("message", out var messageObj) ||
                !messageObj.TryGetProperty("content", out var contentProp) ||
                contentProp.ValueKind != JsonValueKind.String)
            {
                logger.LogWarning("Groq API response missing choices[0].message.content for model {Model}.", model);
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
            logger.LogWarning(ex, "Groq API request timed out after {LatencyMs}ms.", stopwatch.ElapsedMilliseconds);
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.Timeout);
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException)
        {
            stopwatch.Stop();
            logger.LogWarning(ex, "Groq API request failed after {LatencyMs}ms.", stopwatch.ElapsedMilliseconds);
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.UpstreamUnavailable);
        }
    }

    public async IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            yield return new AssistantStreamChunk(null, FailureReason: AssistantProviderFailureReason.NotConfigured);
            yield break;
        }

        var model = string.IsNullOrWhiteSpace(_options.Model) ? "openai/gpt-oss-20b" : _options.Model.Trim();
        var maxTokens = Math.Clamp(_options.MaxCompletionTokens, 64, 2048);
        var temperature = Math.Clamp(_options.Temperature, 0.0, 1.0);

        var payload = new GroqStreamCompletionRequest(
            model,
            messages.Select(m => new GroqMessagePayload(m.Role, m.Content)).ToList(),
            maxTokens,
            temperature,
            Stream: true);

        var stopwatch = Stopwatch.StartNew();
        HttpResponseMessage? response = null;
        AssistantProviderFailureReason? connectFailure = null;

        try
        {
            var client = httpClientFactory.CreateClient("GroqApi");
            using var request = new HttpRequestMessage(HttpMethod.Post, "chat/completions")
            {
                Content = new StringContent(
                    JsonSerializer.Serialize(payload, SerializerOptions),
                    Encoding.UTF8,
                    "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey.Trim());
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/event-stream"));

            response = await client.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                logger.LogWarning("Groq API stream returned 429 TooManyRequests for model {Model}.", model);
                connectFailure = AssistantProviderFailureReason.RateLimited;
            }
            else if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "Groq API stream returned HTTP {StatusCode} for model {Model}.",
                    (int)response.StatusCode,
                    model);
                connectFailure = AssistantProviderFailureReason.UpstreamUnavailable;
            }
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(ex, "Groq API stream timed out before headers.");
            connectFailure = AssistantProviderFailureReason.Timeout;
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "Groq API stream failed before headers.");
            connectFailure = AssistantProviderFailureReason.UpstreamUnavailable;
        }

        if (connectFailure is not null || response is null)
        {
            response?.Dispose();
            yield return new AssistantStreamChunk(null, FailureReason: connectFailure ?? AssistantProviderFailureReason.UpstreamUnavailable);
            yield break;
        }

        using (response)
        {
            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var reader = new StreamReader(stream, Encoding.UTF8);

            var resolvedModel = model;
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
                    logger.LogWarning(ex, "Groq API stream interrupted.");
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
                        delta.TryGetProperty("content", out var contentProp) &&
                        contentProp.ValueKind == JsonValueKind.String)
                    {
                        deltaText = contentProp.GetString();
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

            stopwatch.Stop();
            yield return new AssistantStreamChunk(
                DeltaText: null,
                Model: resolvedModel,
                PromptTokens: promptTokens,
                CompletionTokens: completionTokens,
                LatencyMs: (int)stopwatch.ElapsedMilliseconds);
        }
    }

    private sealed record GroqChatCompletionRequest(
        [property: JsonPropertyName("model")] string Model,
        [property: JsonPropertyName("messages")] IReadOnlyList<GroqMessagePayload> Messages,
        [property: JsonPropertyName("max_completion_tokens")] int MaxCompletionTokens,
        [property: JsonPropertyName("temperature")] double Temperature);

    private sealed record GroqStreamCompletionRequest(
        [property: JsonPropertyName("model")] string Model,
        [property: JsonPropertyName("messages")] IReadOnlyList<GroqMessagePayload> Messages,
        [property: JsonPropertyName("max_completion_tokens")] int MaxCompletionTokens,
        [property: JsonPropertyName("temperature")] double Temperature,
        [property: JsonPropertyName("stream")] bool Stream);

    private sealed record GroqMessagePayload(
        [property: JsonPropertyName("role")] string Role,
        [property: JsonPropertyName("content")] string Content);
}
