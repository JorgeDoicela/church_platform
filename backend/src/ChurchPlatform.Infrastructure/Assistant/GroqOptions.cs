namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class GroqOptions
{
    public const string SectionName = "Groq";

    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://api.groq.com/openai/v1/";
    public string Model { get; set; } = "llama-3.1-8b-instant";
    public int MaxCompletionTokens { get; set; } = 450;
    public double Temperature { get; set; } = 0.3;
    public int TimeoutSeconds { get; set; } = 15;
}
