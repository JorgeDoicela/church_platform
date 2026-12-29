using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Search.Services;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class PublicSearchServiceTests
{
    [Fact]
    public async Task SearchAsync_ReturnsValidationError_WhenQueryExceedsMaxLength()
    {
        var repo = new StubPublicSearchRepository();
        var service = new PublicSearchService(repo);

        var longQuery = new string('a', PublicSearchService.MaxQueryLength + 1);
        var result = await service.SearchAsync(longQuery);

        Assert.True(result.IsFailure);
        Assert.Equal(ErrorType.Validation, result.Error.Type);
        Assert.Equal("Search.QueryTooLong", result.Error.Code);
        Assert.Equal(0, repo.SearchCalls);
    }

    [Fact]
    public async Task SearchAsync_ReturnsValidationError_WhenScopeIsInvalid()
    {
        var repo = new StubPublicSearchRepository();
        var service = new PublicSearchService(repo);

        var result = await service.SearchAsync("romanos", scope: "invalid-scope");

        Assert.True(result.IsFailure);
        Assert.Equal(ErrorType.Validation, result.Error.Type);
        Assert.Equal("Search.InvalidScope", result.Error.Code);
        Assert.Equal(0, repo.SearchCalls);
    }

    [Fact]
    public async Task SearchAsync_ReturnsEmptyResponse_WhenQueryIsShorterThanMinLength()
    {
        var repo = new StubPublicSearchRepository();
        var service = new PublicSearchService(repo);

        var result = await service.SearchAsync(" a ");

        Assert.True(result.IsSuccess);
        Assert.Equal("a", result.Value.Query);
        Assert.Equal("all", result.Value.Scope);
        Assert.Equal(0, result.Value.TotalResults);
        Assert.Equal(0, repo.SearchCalls);
    }

    [Fact]
    public async Task SearchAsync_MapsAllDomainsAndCalculatesTotalsCorrectly()
    {
        var repo = new StubPublicSearchRepository
        {
            NextResult = new PublicUnifiedSearchResult(
                Sermons: new PublicSearchSectionResult<PublicSermonSearchHitRow>(
                    [
                        new PublicSermonSearchHitRow(
                            Guid.NewGuid(),
                            "fe-que-obra",
                            "Fe que obra",
                            "Resumen",
                            "Pastor Juan",
                            "Pastor",
                            new DateOnly(2026, 11, 1),
                            "Santiago 2:14",
                            "Santiago",
                            "serie-santiago",
                            "Carta de Santiago",
                            null,
                            2400,
                            "[\"fe\",\"obras\"]",
                            4.56789)
                    ],
                    TotalCount: 3),
                Series: new PublicSearchSectionResult<PublicSeriesSearchHitRow>(
                    [
                        new PublicSeriesSearchHitRow(
                            Guid.NewGuid(),
                            "serie-santiago",
                            "Carta de Santiago",
                            "Estudio práctico",
                            "Santiago 1-5",
                            null,
                            "Active",
                            6,
                            3.12345)
                    ],
                    TotalCount: 1),
                Events: new PublicSearchSectionResult<PublicEventSearchHitRow>(
                    [
                        new PublicEventSearchHitRow(
                            Guid.NewGuid(),
                            "retiro-jovenes",
                            "Retiro de Jóvenes",
                            "Fin de semana",
                            new DateOnly(2027, 2, 14),
                            new TimeOnly(9, 0),
                            new TimeOnly(17, 0),
                            "Sede Principal",
                            "/img/retiro.webp",
                            true,
                            true,
                            2.5)
                    ],
                    TotalCount: 1),
                Schedules: new PublicSearchSectionResult<PublicScheduleSearchHitRow>(
                    [
                        new PublicScheduleSearchHitRow(
                            Guid.NewGuid(),
                            "Culto Dominical",
                            "Principal",
                            "Adoración y predicación",
                            0,
                            new TimeOnly(10, 0),
                            new TimeOnly(12, 0),
                            "Hybrid",
                            "Templo Principal",
                            "Toda la familia",
                            true,
                            3.0)
                    ],
                    TotalCount: 2),
                Broadcasts: new PublicSearchSectionResult<PublicBroadcastSearchHitRow>(
                    [
                        new PublicBroadcastSearchHitRow(
                            Guid.NewGuid(),
                            "culto-domingo",
                            "Culto en Vivo",
                            "Transmisión dominical",
                            "Pastor Juan",
                            "Santiago",
                            "Santiago 2",
                            "Live",
                            DateTimeOffset.UtcNow,
                            null,
                            5.0)
                    ],
                    TotalCount: 1),
                Donations: new PublicSearchSectionResult<PublicDonationSearchHitRow>(
                    [
                        new PublicDonationSearchHitRow(Guid.NewGuid(), "fund", "Misiones", "Apoyo misionero", "Mateo 28:19", "MISIONES", 2.0),
                        new PublicDonationSearchHitRow(Guid.NewGuid(), "faq", "¿Emiten certificado?", "Sí, a solicitud.", null, null, 1.8)
                    ],
                    TotalCount: 2))
        };

        var service = new PublicSearchService(repo);
        var result = await service.SearchAsync("  santiago  ", scope: "ALL", limit: 10);

        Assert.True(result.IsSuccess);
        Assert.Equal(PublicSearchScope.All, repo.LastScope);
        Assert.Equal(10, result.Value.TotalResults);
        Assert.Equal(3, result.Value.TotalSermons);
        Assert.Equal(["fe", "obras"], result.Value.Sermons[0].Tags);
        Assert.Equal(4.5679, result.Value.Sermons[0].RelevanceScore);
        Assert.Equal("Domingo", result.Value.Schedules[0].DayName);
        Assert.Equal("destinos-ofrenda", result.Value.Donations[0].Fragment);
        Assert.Equal("preguntas-frecuentes", result.Value.Donations[1].Fragment);
    }

    [Fact]
    public async Task GetSuggestionsAsync_ReturnsRepositorySuggestions()
    {
        var repo = new StubPublicSearchRepository
        {
            NextSuggestions = new PublicSearchSuggestionsRow(
                LiveHighlight: new PublicSearchLiveHighlightRow(
                    Guid.NewGuid(),
                    "culto-en-vivo",
                    "Culto Dominical",
                    "Live",
                    DateTimeOffset.UtcNow),
                UpcomingEvents:
                [
                    new PublicSearchUpcomingEventRow(
                        Guid.NewGuid(),
                        "vigilia",
                        "Vigilia de Oración",
                        new DateOnly(2027, 1, 15),
                        new TimeOnly(19, 30),
                        "Templo")
                ],
                PopularTopics: ["Romanos", "Juan"])
        };

        var service = new PublicSearchService(repo);
        var result = await service.GetSuggestionsAsync();

        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value.LiveHighlight);
        Assert.Equal("Live", result.Value.LiveHighlight!.Status);
        Assert.Single(result.Value.UpcomingEvents);
        Assert.Equal(["Romanos", "Juan"], result.Value.PopularTopics);
    }

    private sealed class StubPublicSearchRepository : IPublicSearchRepository
    {
        public int SearchCalls { get; private set; }
        public PublicSearchScope LastScope { get; private set; }
        public PublicUnifiedSearchResult NextResult { get; set; } = new(
            new([], 0),
            new([], 0),
            new([], 0),
            new([], 0),
            new([], 0),
            new([], 0));

        public PublicSearchSuggestionsRow NextSuggestions { get; set; } = new(null, [], []);

        public Task<PublicUnifiedSearchResult> SearchAsync(
            string normalizedQuery,
            string? prefixTsQuery,
            PublicSearchScope scope,
            int limit,
            CancellationToken cancellationToken = default)
        {
            SearchCalls++;
            LastScope = scope;
            return Task.FromResult(NextResult);
        }

        public Task<PublicSearchSuggestionsRow> GetSuggestionsAsync(
            CancellationToken cancellationToken = default)
        {
            return Task.FromResult(NextSuggestions);
        }
    }
}
