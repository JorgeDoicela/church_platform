namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class CloudflareAiOptions
{
    public const string SectionName = "CloudflareAi";
    public const string DefaultPrimaryModel = "@cf/mistralai/mistral-small-3.1-24b-instruct";
    public const string DefaultBaseUrl = "https://api.cloudflare.com/client/v4/";

    public string AccountId { get; set; } = string.Empty;
    public string ApiToken { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = DefaultBaseUrl;
    public string Model { get; set; } = DefaultPrimaryModel;
    public string[] FallbackModels { get; set; } =
    [
        "@cf/meta/llama-4-scout-17b-16e-instruct",
        "@cf/meta/llama-3.1-8b-instruct-fast"
    ];
    public int MaxCompletionTokens { get; set; } = 600;
    public double Temperature { get; set; } = 0.3;
    public int TimeoutSeconds { get; set; } = 20;

    public string ResolveChatCompletionsPath() =>
        $"accounts/{AccountId.Trim()}/ai/v1/chat/completions";

    public IReadOnlyList<string> ResolveModelChain()
    {
        var chain = new List<string>(1 + (FallbackModels?.Length ?? 0));
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        var primary = string.IsNullOrWhiteSpace(Model) ? DefaultPrimaryModel : Model.Trim();
        if (seen.Add(primary))
        {
            chain.Add(primary);
        }

        if (FallbackModels is not null)
        {
            foreach (var candidate in FallbackModels)
            {
                if (string.IsNullOrWhiteSpace(candidate))
                {
                    continue;
                }

                var trimmed = candidate.Trim();
                if (seen.Add(trimmed))
                {
                    chain.Add(trimmed);
                }
            }
        }

        return chain;
    }
}
