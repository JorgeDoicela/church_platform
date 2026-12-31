namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class DeepSeekOptions
{
    public const string SectionName = "DeepSeek";
    public const string DefaultPrimaryModel = "deepseek-chat";
    public const string DefaultBaseUrl = "https://api.deepseek.com/";

    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = DefaultBaseUrl;
    public string Model { get; set; } = DefaultPrimaryModel;
    public string[] FallbackModels { get; set; } = [];
    public int MaxCompletionTokens { get; set; } = 600;
    public double Temperature { get; set; } = 0.3;
    public int TimeoutSeconds { get; set; } = 20;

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
