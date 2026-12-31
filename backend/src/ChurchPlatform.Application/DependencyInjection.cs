using ChurchPlatform.Application.Assistant.Services;
using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Application.Donations.Services;
using ChurchPlatform.Application.Events.Services;
using ChurchPlatform.Application.Identity;
using ChurchPlatform.Application.Ministries.Services;
using ChurchPlatform.Application.Pastoral.Services;
using ChurchPlatform.Application.Schedules.Services;
using ChurchPlatform.Application.Search.Services;
using ChurchPlatform.Application.Sermons.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ChurchPlatform.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IPasswordResetService, PasswordResetService>();
        services.AddScoped<IPasskeyService, PasskeyService>();
        services.AddScoped<IMediaProjectService, MediaProjectService>();
        services.AddScoped<ICoordinationTaskService, CoordinationTaskService>();
        services.AddScoped<IFeaturedQuoteService, FeaturedQuoteService>();
        services.AddScoped<ILiveBroadcastService, LiveBroadcastService>();
        services.AddScoped<ILiveChannelService, LiveChannelService>();
        services.AddScoped<IBroadcastAnalyticsService, BroadcastAnalyticsService>();
        services.AddScoped<IBroadcastPrayerService, BroadcastPrayerService>();
        services.AddScoped<ISermonService, SermonService>();
        services.AddScoped<ISermonSeriesService, SermonSeriesService>();
        services.AddScoped<IServiceScheduleService, ServiceScheduleService>();
        services.AddScoped<IChurchEventService, ChurchEventService>();
        services.AddScoped<IChurchMinistryService, ChurchMinistryService>();
        services.AddScoped<IPastoralCareService, PastoralCareService>();
        services.AddScoped<IDonationService, DonationService>();
        services.AddScoped<IAssistantService, AssistantService>();
        services.AddScoped<IPublicSearchService, PublicSearchService>();

        return services;
    }
}
