namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class GroqOptions
{
    public const string SectionName = "Groq";
    public const string DefaultPrimaryModel = "openai/gpt-oss-20b";

    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://api.groq.com/openai/v1/";
    public string Model { get; set; } = DefaultPrimaryModel;
    public string[] FallbackModels { get; set; } =
    [
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b"
    ];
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
