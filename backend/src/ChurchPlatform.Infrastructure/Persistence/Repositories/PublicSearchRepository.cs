using System.Data;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using NpgsqlTypes;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class PublicSearchRepository(ApplicationDbContext dbContext) : IPublicSearchRepository
{
    private const string SearchSermonsSql = """
        WITH params AS (
            SELECT
                public.immutable_unaccent(lower(@query)) AS q_norm,
                websearch_to_tsquery('spanish', public.immutable_unaccent(@query)) AS tsq_web,
                CASE
                    WHEN @prefix_tsquery IS NOT NULL AND length(@prefix_tsquery) > 0
                        THEN to_tsquery('spanish', @prefix_tsquery)
                    ELSE NULL::tsquery
                END AS tsq_prefix,
                '%' || replace(replace(replace(public.immutable_unaccent(lower(@query)), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS q_like,
                length(public.immutable_unaccent(lower(@query))) AS q_len
        ),
        ranked AS (
            SELECT
                s."Id",
                s."Slug",
                s."Title",
                s."Summary",
                s."SpeakerName",
                s."SpeakerRole",
                s."PreachedOn",
                s."ScriptureReference",
                s."BibleBook",
                ser."Slug" AS "SeriesSlug",
                ser."Title" AS "SeriesTitle",
                s."ThumbnailUrl",
                s."DurationSeconds",
                s."TagsJson",
                s."PublishedAtUtc",
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + GREATEST(
                        word_similarity(p.q_norm, doc.title_norm),
                        word_similarity(p.q_norm, doc.meta_norm) * 0.85,
                        word_similarity(p.q_norm, doc.series_norm) * 0.80
                      ) * 2.4
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.meta_norm LIKE p.q_like ESCAPE '\' THEN 0.9 ELSE 0.0 END
                    + CASE WHEN doc.tags_norm LIKE p.q_like ESCAPE '\' THEN 0.7 ELSE 0.0 END
                    + CASE WHEN s."IsFeatured" THEN 0.15 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM sermons.sermons s
            LEFT JOIN sermons.sermon_series ser ON ser."Id" = s."SeriesId"
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(s."Title", ''))) AS title_norm,
                    public.immutable_unaccent(lower(
                        coalesce(s."SpeakerName", '') || ' ' ||
                        coalesce(s."ScriptureReference", '') || ' ' ||
                        coalesce(s."BibleBook", '')
                    )) AS meta_norm,
                    public.immutable_unaccent(lower(coalesce(ser."Title", ''))) AS series_norm,
                    public.immutable_unaccent(lower(coalesce(s."TagsJson"::text, ''))) AS tags_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(s."Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(s."ScriptureReference", '') || ' ' || coalesce(s."BibleBook", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(s."SpeakerName", ''))), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(s."Summary", '') || ' ' || coalesce(s."KeyQuote", ''))), 'C')
                    ) AS search_vector
            ) doc
            WHERE s."Status" = 'Published'
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.meta_norm LIKE p.q_like ESCAPE '\'
                 OR doc.series_norm LIKE p.q_like ESCAPE '\'
                 OR doc.tags_norm LIKE p.q_like ESCAPE '\'
                 OR (
                        p.q_len >= 3 AND (
                            word_similarity(p.q_norm, doc.title_norm) >= 0.34
                         OR word_similarity(p.q_norm, doc.meta_norm) >= 0.36
                         OR (doc.series_norm <> '' AND word_similarity(p.q_norm, doc.series_norm) >= 0.36)
                        )
                    )
              )
        )
        SELECT
            r."Id",
            r."Slug",
            r."Title",
            r."Summary",
            r."SpeakerName",
            r."SpeakerRole",
            r."PreachedOn",
            r."ScriptureReference",
            r."BibleBook",
            r."SeriesSlug",
            r."SeriesTitle",
            r."ThumbnailUrl",
            r."DurationSeconds",
            r."TagsJson",
            r.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM ranked r
        ORDER BY r.relevance_score DESC, r."PreachedOn" DESC, r."PublishedAtUtc" DESC NULLS LAST
        LIMIT @limit;
        """;

    public async Task<PublicSermonSearchResult> SearchPublishedSermonsAsync(
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var connection = dbContext.Database.GetDbConnection();
        var shouldClose = connection.State != ConnectionState.Open;
        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = SearchSermonsSql;
            command.CommandType = CommandType.Text;

            command.Parameters.Add(new NpgsqlParameter("query", NpgsqlDbType.Text)
            {
                Value = normalizedQuery
            });
            command.Parameters.Add(new NpgsqlParameter("prefix_tsquery", NpgsqlDbType.Text)
            {
                Value = (object?)prefixTsQuery ?? DBNull.Value
            });
            command.Parameters.Add(new NpgsqlParameter("limit", NpgsqlDbType.Integer)
            {
                Value = limit
            });

            var items = new List<PublicSermonSearchHitRow>(limit);
            var totalCount = 0;

            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                if (items.Count == 0)
                {
                    totalCount = reader.GetInt32(15);
                }

                items.Add(new PublicSermonSearchHitRow(
                    Id: reader.GetGuid(0),
                    Slug: reader.GetString(1),
                    Title: reader.GetString(2),
                    Summary: reader.GetString(3),
                    SpeakerName: reader.GetString(4),
                    SpeakerRole: reader.GetString(5),
                    PreachedOn: reader.GetFieldValue<DateOnly>(6),
                    ScriptureReference: reader.GetString(7),
                    BibleBook: reader.GetString(8),
                    SeriesSlug: reader.IsDBNull(9) ? null : reader.GetString(9),
                    SeriesTitle: reader.IsDBNull(10) ? null : reader.GetString(10),
                    ThumbnailUrl: reader.IsDBNull(11) ? null : reader.GetString(11),
                    DurationSeconds: reader.IsDBNull(12) ? null : reader.GetInt32(12),
                    TagsJson: reader.GetString(13),
                    RelevanceScore: reader.GetDouble(14)));
            }

            return new PublicSermonSearchResult(items, totalCount);
        }
        finally
        {
            if (shouldClose && connection.State == ConnectionState.Open)
            {
                await connection.CloseAsync();
            }
        }
    }
}
