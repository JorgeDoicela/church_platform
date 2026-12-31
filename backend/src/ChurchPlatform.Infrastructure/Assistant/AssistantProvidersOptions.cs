namespace ChurchPlatform.Infrastructure.Assistant;

public static class AssistantProviderNames
{
    public const string Groq = "Groq";
    public const string Gemini = "Gemini";
    public const string Cloudflare = "Cloudflare";
    public const string DeepSeek = "DeepSeek";
}

public sealed class AssistantProvidersOptions
{
    public const string SectionName = "AssistantProviders";

    public static readonly string[] DefaultOrder =
    [
        AssistantProviderNames.Groq,
        AssistantProviderNames.Gemini,
        AssistantProviderNames.Cloudflare,
        AssistantProviderNames.DeepSeek
    ];

    public string[] ProviderOrder { get; set; } = [.. DefaultOrder];

    public IReadOnlyList<string> ResolveProviderOrder()
    {
        var order = new List<string>(3);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        if (ProviderOrder is not null)
        {
            foreach (var raw in ProviderOrder)
            {
                if (string.IsNullOrWhiteSpace(raw))
                {
                    continue;
                }

                var trimmed = raw.Trim();
                if (seen.Add(trimmed))
                {
                    order.Add(trimmed);
                }
            }
        }

        if (order.Count == 0)
        {
            return DefaultOrder;
        }

        return order;
    }
}
