using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Search.Services;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class PublicSearchServiceTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("a")]
    public async Task SearchAsync_ReturnsEmptyWithoutQueryingRepository_WhenQueryTooShort(string? query)
    {
        var repository = new FakePublicSearchRepository();
        var service = new PublicSearchService(repository);

        var result = await service.SearchAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(0, result.Value!.TotalSermons);
        Assert.Empty(result.Value.Sermons);
        Assert.Equal(0, repository.CallCount);
    }

    [Fact]
    public async Task SearchAsync_ReturnsValidationError_WhenQueryExceedsMaxLength()
    {
        var repository = new FakePublicSearchRepository();
        var service = new PublicSearchService(repository);
        var tooLong = new string('a', PublicSearchService.MaxQueryLength + 1);

        var result = await service.SearchAsync(tooLong);

        Assert.True(result.IsFailure);
        Assert.Equal("Search.QueryTooLong", result.Error.Code);
        Assert.Equal(0, repository.CallCount);
    }

    [Fact]
    public async Task SearchAsync_ClampsLimitNormalizesWhitespaceAndMapsResults()
    {
        var expectedId = Guid.NewGuid();
        var repository = new FakePublicSearchRepository
        {
            NextResult = new PublicSermonSearchResult(
                Items:
                [
                    new PublicSermonSearchHitRow(
                        Id: expectedId,
                        Slug: "gracia-soberana",
                        Title: "Gracia Soberana",
                        Summary: "Estudio expositivo.",
                        SpeakerName: "Pastor Juan",
                        SpeakerRole: "Pastor",
                        PreachedOn: new DateOnly(2026, 12, 1),
                        ScriptureReference: "Efesios 2:8-9",
                        BibleBook: "Efesios",
                        SeriesSlug: "efesios",
                        SeriesTitle: "Carta a los Efesios",
                        ThumbnailUrl: "/uploads/sermons/gracia.webp",
                        DurationSeconds: 2400,
                        TagsJson: "[\"gracia\",\"fe\"]",
                        RelevanceScore: 4.123456)
                ],
                TotalCount: 3)
        };
        var service = new PublicSearchService(repository);

        var result = await service.SearchAsync("   oración   en   efesios  ", limit: 99);

        Assert.True(result.IsSuccess);
        Assert.Equal(1, repository.CallCount);
        Assert.Equal("oración en efesios", repository.LastQuery);
        Assert.Equal("oracion:* & en:* & efesios:*", repository.LastPrefixTsQuery);
        Assert.Equal(PublicSearchService.MaxLimit, repository.LastLimit);

        var payload = result.Value!;
        Assert.Equal(3, payload.TotalSermons);
        var hit = Assert.Single(payload.Sermons);
        Assert.Equal(expectedId, hit.Id);
        Assert.Equal(["gracia", "fe"], hit.Tags);
        Assert.Equal(4.1235, hit.RelevanceScore);
    }

    [Fact]
    public async Task SearchAsync_SanitizesTsQueryOperatorsAndHandlesInvalidTagsJson()
    {
        var repository = new FakePublicSearchRepository
        {
            NextResult = new PublicSermonSearchResult(
                Items:
                [
                    new PublicSermonSearchHitRow(
                        Id: Guid.NewGuid(),
                        Slug: "romanos-8",
                        Title: "Ninguna Condenación",
                        Summary: "Romanos 8",
                        SpeakerName: "Pastor",
                        SpeakerRole: "Pastor",
                        PreachedOn: new DateOnly(2026, 11, 20),
                        ScriptureReference: "Romanos 8:1",
                        BibleBook: "Romanos",
                        SeriesSlug: null,
                        SeriesTitle: null,
                        ThumbnailUrl: null,
                        DurationSeconds: null,
                        TagsJson: "{not-valid-json",
                        RelevanceScore: 2.5)
                ],
                TotalCount: 1)
        };
        var service = new PublicSearchService(repository);

        var result = await service.SearchAsync("romanos:8 & !'drop' | señor");

        Assert.True(result.IsSuccess);
        Assert.Equal("romanos:* & 8 & drop:* & senor:*", repository.LastPrefixTsQuery);
        Assert.Empty(result.Value!.Sermons[0].Tags);
    }

    private sealed class FakePublicSearchRepository : IPublicSearchRepository
    {
        public int CallCount { get; private set; }
        public string? LastQuery { get; private set; }
        public string? LastPrefixTsQuery { get; private set; }
        public int LastLimit { get; private set; }
        public PublicSermonSearchResult NextResult { get; set; } =
            new(Array.Empty<PublicSermonSearchHitRow>(), 0);

        public Task<PublicSermonSearchResult> SearchPublishedSermonsAsync(
            string normalizedQuery,
            string? prefixTsQuery,
            int limit,
            CancellationToken cancellationToken = default)
        {
            CallCount++;
            LastQuery = normalizedQuery;
            LastPrefixTsQuery = prefixTsQuery;
            LastLimit = limit;
            return Task.FromResult(NextResult);
        }
    }
}
