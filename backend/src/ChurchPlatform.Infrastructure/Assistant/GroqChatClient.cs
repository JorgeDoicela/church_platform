using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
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

        var model = string.IsNullOrWhiteSpace(_options.Model) ? "llama-3.1-8b-instant" : _options.Model.Trim();
        var maxTokens = Math.Clamp(_options.MaxCompletionTokens, 64, 1024);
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

    private sealed record GroqChatCompletionRequest(
        [property: JsonPropertyName("model")] string Model,
        [property: JsonPropertyName("messages")] IReadOnlyList<GroqMessagePayload> Messages,
        [property: JsonPropertyName("max_completion_tokens")] int MaxCompletionTokens,
        [property: JsonPropertyName("temperature")] double Temperature);

    private sealed record GroqMessagePayload(
        [property: JsonPropertyName("role")] string Role,
        [property: JsonPropertyName("content")] string Content);
}
