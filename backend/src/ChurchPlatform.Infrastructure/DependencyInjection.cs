using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Infrastructure.Assistant;
using ChurchPlatform.Infrastructure.Auth;
using ChurchPlatform.Infrastructure.Broadcasting;
using ChurchPlatform.Infrastructure.Email;
using ChurchPlatform.Infrastructure.Pastoral;
using ChurchPlatform.Infrastructure.Persistence;
using ChurchPlatform.Infrastructure.Persistence.Repositories;
using ChurchPlatform.Infrastructure.Security;
using ChurchPlatform.Infrastructure.Sermons;
using ChurchPlatform.Infrastructure.Storage;
using Fido2NetLib;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ChurchPlatform.Infrastructure;

public sealed class SystemDateTimeProvider : IDateTimeProvider
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
}

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString)
            || connectionString.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Connection string 'ConnectionStrings:DefaultConnection' is not configured. Define it via 'dotnet user-secrets' (Development) or /etc/church_platform/appsettings.Production.json (Production).");
        }

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql =>
                npgsql.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName)));

        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ApplicationDbContext>());
        services.AddScoped<DbInitializer>();
        services.AddScoped<DevelopmentCorpusSeeder>();

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IPasskeyRepository, PasskeyRepository>();
        services.AddScoped<IPasswordResetTokenRepository, PasswordResetTokenRepository>();
        services.AddScoped<IMinistryRepository, MinistryRepository>();
        services.AddScoped<IMediaProjectRepository, MediaProjectRepository>();
        services.AddScoped<ICoordinationTaskRepository, CoordinationTaskRepository>();
        services.AddScoped<IFeaturedQuoteRepository, FeaturedQuoteRepository>();
        services.AddScoped<ILiveBroadcastRepository, LiveBroadcastRepository>();
        services.AddScoped<ILiveChannelRepository, LiveChannelRepository>();
        services.AddScoped<IBroadcastAnalyticsRepository, BroadcastAnalyticsRepository>();
        services.AddScoped<IBroadcastPrayerRepository, BroadcastPrayerRepository>();
        services.AddScoped<ISermonRepository, SermonRepository>();
        services.AddScoped<ISermonSeriesRepository, SermonSeriesRepository>();
        services.AddScoped<IPublicSearchRepository, PublicSearchRepository>();
        services.AddScoped<IServiceScheduleRepository, ServiceScheduleRepository>();
        services.AddScoped<IChurchEventRepository, ChurchEventRepository>();
        services.AddScoped<IChurchMinistryRepository, ChurchMinistryRepository>();
        services.AddScoped<ICareGuideRepository, CareGuideRepository>();
        services.AddScoped<ICareRequestRepository, CareRequestRepository>();
        services.AddScoped<IScriptureTopicRepository, ScriptureTopicRepository>();
        services.AddScoped<ICareVideoRepository, CareVideoRepository>();
        services.AddScoped<ICareVideoMetadataProvider, CareVideoMetadataProvider>();
        services.AddScoped<IDonationChannelRepository, DonationChannelRepository>();
        services.AddScoped<IDonationFundRepository, DonationFundRepository>();
        services.AddScoped<IDonationFaqRepository, DonationFaqRepository>();
        services.AddScoped<IAssistantConversationRepository, AssistantConversationRepository>();
        services.AddScoped<IAssistantContextProvider, CachedAssistantContextProvider>();
        services.AddSingleton<OpenAiCompatibleChatTransport>();
        services.AddSingleton<IAssistantChatProvider, GroqChatProvider>();
        services.AddSingleton<IAssistantChatProvider, GeminiChatProvider>();
        services.AddSingleton<IAssistantChatProvider, CloudflareAiChatProvider>();
        services.AddSingleton<IAssistantChatProvider, DeepSeekChatProvider>();
        services.AddSingleton<IAssistantChatClient, FailoverAssistantChatClient>();
        services.AddScoped<ISermonVideoMetadataProvider, SermonVideoMetadataProvider>();
        services.AddScoped<ILivePlatformMetadataProvider, PlatformMetadataProvider>();
        services.AddSingleton<IYouTubeMetricsClient, YouTubeMetricsClient>();
        services.AddSingleton<IAnalyticsSaltProvider, ConfiguredAnalyticsSaltProvider>();

        services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddSingleton<IPasswordResetLinkBuilder, PasswordResetLinkBuilder>();
        services.AddScoped<ResendEmailSender>();
        services.AddScoped<SmtpEmailSender>();
        services.AddScoped<IEmailSender>(sp =>
        {
            var emailOptions = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<EmailOptions>>().Value;
            return string.Equals(
                emailOptions.ResolveEffectiveProvider(),
                EmailProviders.Smtp,
                StringComparison.OrdinalIgnoreCase)
                ? sp.GetRequiredService<SmtpEmailSender>()
                : sp.GetRequiredService<ResendEmailSender>();
        });
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));
        services.Configure<WebAuthnOptions>(configuration.GetSection(WebAuthnOptions.SectionName));
        services.Configure<PublicMediaOptions>(configuration.GetSection(PublicMediaOptions.SectionName));
        services.Configure<YouTubeApiOptions>(configuration.GetSection(YouTubeApiOptions.SectionName));
        services.Configure<BroadcastingAnalyticsOptions>(configuration.GetSection(BroadcastingAnalyticsOptions.SectionName));
        services.Configure<AssistantProvidersOptions>(configuration.GetSection(AssistantProvidersOptions.SectionName));
        services.Configure<GroqOptions>(configuration.GetSection(GroqOptions.SectionName));
        services.Configure<GeminiOptions>(configuration.GetSection(GeminiOptions.SectionName));
        services.Configure<CloudflareAiOptions>(configuration.GetSection(CloudflareAiOptions.SectionName));
        services.Configure<DeepSeekOptions>(configuration.GetSection(DeepSeekOptions.SectionName));
        services.Configure<CloudflareTurnstileOptions>(configuration.GetSection(CloudflareTurnstileOptions.SectionName));

        services.AddMemoryCache();
        var webAuthnOptions = configuration.GetSection(WebAuthnOptions.SectionName).Get<WebAuthnOptions>()
            ?? new WebAuthnOptions();

        services.AddSingleton<IFido2>(_ => new Fido2(new Fido2Configuration
        {
            RPID = webAuthnOptions.RpId,
            RPName = webAuthnOptions.RpName,
            Origins = new HashSet<string>(webAuthnOptions.Origins, StringComparer.OrdinalIgnoreCase),
            TimestampDriftTolerance = webAuthnOptions.TimestampDriftTolerance
        }));
        services.AddSingleton<IWebAuthnChallengeStore, InMemoryWebAuthnChallengeStore>();
        services.AddScoped<IWebAuthnProvider, Fido2WebAuthnProvider>();

        services.AddSingleton<IPublicImageStorageService, PublicWebpImageStorageService>();
        services.AddSingleton<ITurnstileVerifier, CloudflareTurnstileVerifier>();
        services.AddSingleton<IDonationQrTokenService, DonationQrTokenService>();

        var emailOptions = configuration.GetSection(EmailOptions.SectionName).Get<EmailOptions>() ?? new EmailOptions();
        _ = emailOptions.ResolveEffectiveProvider();
        var resendBaseUrl = string.IsNullOrWhiteSpace(emailOptions.ResendBaseUrl)
            ? "https://api.resend.com/"
            : emailOptions.ResendBaseUrl.TrimEnd('/') + "/";
        var emailTimeout = TimeSpan.FromSeconds(Math.Clamp(emailOptions.TimeoutSeconds, 5, 30));

        services.AddHttpClient(ResendEmailSender.HttpClientName, client =>
        {
            client.BaseAddress = new Uri(resendBaseUrl);
            client.Timeout = emailTimeout;
        });

        var turnstileOptions = configuration.GetSection(CloudflareTurnstileOptions.SectionName).Get<CloudflareTurnstileOptions>()
            ?? new CloudflareTurnstileOptions();
        if (!string.IsNullOrWhiteSpace(turnstileOptions.QrSigningKey)
            && (turnstileOptions.QrSigningKey.Trim().Length < 32
                || turnstileOptions.QrSigningKey.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException(
                "CloudflareTurnstile:QrSigningKey must be at least 32 characters long when configured.");
        }

        var turnstileTimeout = TimeSpan.FromSeconds(Math.Clamp(turnstileOptions.TimeoutSeconds, 3, 20));
        services.AddHttpClient("CloudflareTurnstile", client =>
        {
            client.Timeout = turnstileTimeout;
        });

        services.AddHostedService<BroadcastMetricsSyncBackgroundService>();

        services.AddHttpClient("BroadcastOEmbed", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(5);
        });

        services.AddHttpClient("YouTubeDataApi", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(10);
        });

        var groqOptions = configuration.GetSection(GroqOptions.SectionName).Get<GroqOptions>() ?? new GroqOptions();
        var groqBaseUrl = string.IsNullOrWhiteSpace(groqOptions.BaseUrl)
            ? "https://api.groq.com/openai/v1/"
            : groqOptions.BaseUrl.TrimEnd('/') + "/";
        var groqTimeout = TimeSpan.FromSeconds(Math.Clamp(groqOptions.TimeoutSeconds, 5, 45));

        services.AddHttpClient(GroqChatProvider.HttpClientName, client =>
        {
            client.BaseAddress = new Uri(groqBaseUrl);
            client.Timeout = groqTimeout;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            ConnectTimeout = TimeSpan.FromSeconds(5),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2)
        });

        var geminiOptions = configuration.GetSection(GeminiOptions.SectionName).Get<GeminiOptions>() ?? new GeminiOptions();
        var geminiBaseUrl = string.IsNullOrWhiteSpace(geminiOptions.BaseUrl)
            ? GeminiOptions.DefaultBaseUrl
            : geminiOptions.BaseUrl.TrimEnd('/') + "/";
        var geminiTimeout = TimeSpan.FromSeconds(Math.Clamp(geminiOptions.TimeoutSeconds, 5, 45));

        services.AddHttpClient(GeminiChatProvider.HttpClientName, client =>
        {
            client.BaseAddress = new Uri(geminiBaseUrl);
            client.Timeout = geminiTimeout;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            ConnectTimeout = TimeSpan.FromSeconds(5),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2)
        });

        var cloudflareAiOptions = configuration.GetSection(CloudflareAiOptions.SectionName).Get<CloudflareAiOptions>()
            ?? new CloudflareAiOptions();
        var cloudflareAiBaseUrl = string.IsNullOrWhiteSpace(cloudflareAiOptions.BaseUrl)
            ? CloudflareAiOptions.DefaultBaseUrl
            : cloudflareAiOptions.BaseUrl.TrimEnd('/') + "/";
        var cloudflareAiTimeout = TimeSpan.FromSeconds(Math.Clamp(cloudflareAiOptions.TimeoutSeconds, 5, 45));

        services.AddHttpClient(CloudflareAiChatProvider.HttpClientName, client =>
        {
            client.BaseAddress = new Uri(cloudflareAiBaseUrl);
            client.Timeout = cloudflareAiTimeout;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            ConnectTimeout = TimeSpan.FromSeconds(5),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2)
        });

        var deepSeekOptions = configuration.GetSection(DeepSeekOptions.SectionName).Get<DeepSeekOptions>()
            ?? new DeepSeekOptions();
        var deepSeekBaseUrl = string.IsNullOrWhiteSpace(deepSeekOptions.BaseUrl)
            ? DeepSeekOptions.DefaultBaseUrl
            : deepSeekOptions.BaseUrl.TrimEnd('/') + "/";
        var deepSeekTimeout = TimeSpan.FromSeconds(Math.Clamp(deepSeekOptions.TimeoutSeconds, 5, 45));

        services.AddHttpClient(DeepSeekChatProvider.HttpClientName, client =>
        {
            client.BaseAddress = new Uri(deepSeekBaseUrl);
            client.Timeout = deepSeekTimeout;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            ConnectTimeout = TimeSpan.FromSeconds(5),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2)
        });

        var jwtOptions = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
            ?? throw new InvalidOperationException("Jwt configuration section is missing.");

        if (string.IsNullOrWhiteSpace(jwtOptions.Issuer) || string.IsNullOrWhiteSpace(jwtOptions.Audience))
        {
            throw new InvalidOperationException("Jwt:Issuer and Jwt:Audience must be configured.");
        }

        if (string.IsNullOrWhiteSpace(jwtOptions.SecretKey)
            || jwtOptions.SecretKey.Length < 32
            || jwtOptions.SecretKey.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Jwt:SecretKey must be configured with a secure secret of at least 32 characters via 'dotnet user-secrets' (Development) or /etc/church_platform/appsettings.Production.json (Production).");
        }

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtOptions.Issuer,
                    ValidAudience = jwtOptions.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SecretKey)),
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });

        services.AddSingleton<IAuthorizationPolicyProvider, PermissionAuthorizationPolicyProvider>();
        services.AddSingleton<IAuthorizationHandler, PermissionAuthorizationHandler>();
        services.AddAuthorization();

        return services;
    }
}
