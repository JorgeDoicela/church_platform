namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class GeminiOptions
{
    public const string SectionName = "Gemini";
    public const string DefaultPrimaryModel = "gemini-3.5-flash-lite";
    public const string DefaultBaseUrl = "https://generativelanguage.googleapis.com/v1beta/openai/";

    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = DefaultBaseUrl;
    public string Model { get; set; } = DefaultPrimaryModel;
    public string[] FallbackModels { get; set; } =
    [
        "gemini-3.1-flash-lite",
        "gemini-3.6-flash"
    ];
    public string? ReasoningEffort { get; set; } = "minimal";
    public int MaxCompletionTokens { get; set; } = 600;
    public double Temperature { get; set; } = 0.3;
    public int TimeoutSeconds { get; set; } = 15;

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
