using System.Data;
using System.Data.Common;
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

    private const string SearchSeriesSql = """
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
                ser."Id",
                ser."Slug",
                ser."Title",
                ser."Description",
                ser."ScriptureRange",
                ser."CoverImageUrl",
                ser."Status",
                ser."DisplayOrder",
                COALESCE(cnt.published_count, 0)::int AS published_count,
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + GREATEST(
                        word_similarity(p.q_norm, doc.title_norm),
                        word_similarity(p.q_norm, doc.scripture_norm) * 0.90
                      ) * 2.2
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.scripture_norm LIKE p.q_like ESCAPE '\' THEN 1.0 ELSE 0.0 END
                    + CASE WHEN ser."Status" = 'Active' THEN 0.25 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM sermons.sermon_series ser
            LEFT JOIN (
                SELECT "SeriesId", COUNT(*)::int AS published_count
                FROM sermons.sermons
                WHERE "Status" = 'Published' AND "SeriesId" IS NOT NULL
                GROUP BY "SeriesId"
            ) cnt ON cnt."SeriesId" = ser."Id"
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(ser."Title", ''))) AS title_norm,
                    public.immutable_unaccent(lower(coalesce(ser."ScriptureRange", ''))) AS scripture_norm,
                    public.immutable_unaccent(lower(coalesce(ser."Description", ''))) AS desc_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(ser."Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(ser."ScriptureRange", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(ser."Description", ''))), 'B')
                    ) AS search_vector
            ) doc
            WHERE ser."Status" IN ('Active', 'Completed')
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.scripture_norm LIKE p.q_like ESCAPE '\'
                 OR doc.desc_norm LIKE p.q_like ESCAPE '\'
                 OR (
                        p.q_len >= 3 AND (
                            word_similarity(p.q_norm, doc.title_norm) >= 0.34
                         OR (doc.scripture_norm <> '' AND word_similarity(p.q_norm, doc.scripture_norm) >= 0.36)
                        )
                    )
              )
        )
        SELECT
            r."Id",
            r."Slug",
            r."Title",
            r."Description",
            r."ScriptureRange",
            r."CoverImageUrl",
            r."Status",
            r.published_count,
            r.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM ranked r
        ORDER BY r.relevance_score DESC, r."DisplayOrder" ASC, r.published_count DESC
        LIMIT @limit;
        """;

    private const string SearchEventsSql = """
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
                e."Id",
                e."Slug",
                e."Title",
                e."Description",
                e."EventDate",
                e."StartTime",
                e."EndTime",
                e."Location",
                e."ImageUrl",
                e."IsFeatured",
                (e."EventDate" >= CURRENT_DATE) AS is_upcoming,
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + GREATEST(
                        word_similarity(p.q_norm, doc.title_norm),
                        word_similarity(p.q_norm, doc.location_norm) * 0.85
                      ) * 2.2
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.location_norm LIKE p.q_like ESCAPE '\' THEN 0.9 ELSE 0.0 END
                    + CASE WHEN e."EventDate" >= CURRENT_DATE THEN 0.8 ELSE 0.0 END
                    + CASE WHEN e."IsFeatured" THEN 0.2 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM events.church_events e
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(e."Title", ''))) AS title_norm,
                    public.immutable_unaccent(lower(coalesce(e."Location", ''))) AS location_norm,
                    public.immutable_unaccent(lower(coalesce(e."Description", ''))) AS desc_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(e."Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(e."Location", ''))), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(e."Description", ''))), 'C')
                    ) AS search_vector
            ) doc
            WHERE e."Status" = 'Published'
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.location_norm LIKE p.q_like ESCAPE '\'
                 OR doc.desc_norm LIKE p.q_like ESCAPE '\'
                 OR (
                        p.q_len >= 3 AND (
                            word_similarity(p.q_norm, doc.title_norm) >= 0.34
                         OR (doc.location_norm <> '' AND word_similarity(p.q_norm, doc.location_norm) >= 0.36)
                        )
                    )
              )
        )
        SELECT
            r."Id",
            r."Slug",
            r."Title",
            r."Description",
            r."EventDate",
            r."StartTime",
            r."EndTime",
            r."Location",
            r."ImageUrl",
            r."IsFeatured",
            r.is_upcoming,
            r.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM ranked r
        ORDER BY r.is_upcoming DESC, r.relevance_score DESC, r."EventDate" ASC, r."StartTime" ASC
        LIMIT @limit;
        """;

    private const string SearchSchedulesSql = """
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
                sc."Id",
                sc."Title",
                sc."Badge",
                sc."Description",
                sc."DayOfWeek",
                sc."StartTime",
                sc."EndTime",
                sc."Modality",
                sc."Location",
                sc."AudienceNote",
                sc."IsLiveStreamed",
                sc."DisplayOrder",
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + GREATEST(
                        word_similarity(p.q_norm, doc.title_norm),
                        word_similarity(p.q_norm, doc.meta_norm) * 0.90
                      ) * 2.2
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.meta_norm LIKE p.q_like ESCAPE '\' THEN 1.1 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM schedules.service_schedules sc
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    CASE sc."DayOfWeek"
                        WHEN 0 THEN 'domingo dominical'
                        WHEN 1 THEN 'lunes'
                        WHEN 2 THEN 'martes'
                        WHEN 3 THEN 'miercoles'
                        WHEN 4 THEN 'jueves'
                        WHEN 5 THEN 'viernes'
                        WHEN 6 THEN 'sabado'
                        ELSE ''
                    END || ' ' ||
                    CASE sc."Modality"
                        WHEN 'Online' THEN 'en linea online virtual transmision'
                        WHEN 'Hybrid' THEN 'hibrido presencial en linea virtual transmision'
                        ELSE 'presencial templo'
                    END || ' horario culto reunion' AS semantic_terms
            ) sem
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(sc."Title", '') || ' ' || coalesce(sc."Badge", ''))) AS title_norm,
                    public.immutable_unaccent(lower(
                        sem.semantic_terms || ' ' ||
                        coalesce(sc."Location", '') || ' ' ||
                        coalesce(sc."AudienceNote", '')
                    )) AS meta_norm,
                    public.immutable_unaccent(lower(coalesce(sc."Description", ''))) AS desc_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(sc."Title", '') || ' ' || coalesce(sc."Badge", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(sem.semantic_terms || ' ' || coalesce(sc."Location", ''))), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(sc."Description", '') || ' ' || coalesce(sc."AudienceNote", ''))), 'C')
                    ) AS search_vector
            ) doc
            WHERE sc."IsActive" = TRUE
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.meta_norm LIKE p.q_like ESCAPE '\'
                 OR doc.desc_norm LIKE p.q_like ESCAPE '\'
                 OR (
                        p.q_len >= 3 AND (
                            word_similarity(p.q_norm, doc.title_norm) >= 0.34
                         OR word_similarity(p.q_norm, doc.meta_norm) >= 0.38
                        )
                    )
              )
        )
        SELECT
            r."Id",
            r."Title",
            r."Badge",
            r."Description",
            r."DayOfWeek",
            r."StartTime",
            r."EndTime",
            r."Modality",
            r."Location",
            r."AudienceNote",
            r."IsLiveStreamed",
            r.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM ranked r
        ORDER BY r.relevance_score DESC, r."DisplayOrder" ASC, r."DayOfWeek" ASC, r."StartTime" ASC
        LIMIT @limit;
        """;

    private const string SearchBroadcastsSql = """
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
                b."Id",
                b."Slug",
                b."Title",
                b."Description",
                b."SpeakerName",
                b."SeriesName",
                b."ScriptureReference",
                b."Status",
                b."ScheduledStartUtc",
                b."ThumbnailUrl",
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + GREATEST(
                        word_similarity(p.q_norm, doc.title_norm),
                        word_similarity(p.q_norm, doc.meta_norm) * 0.85
                      ) * 2.2
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.meta_norm LIKE p.q_like ESCAPE '\' THEN 0.9 ELSE 0.0 END
                    + CASE b."Status"
                        WHEN 'Live' THEN 2.0
                        WHEN 'Scheduled' THEN 0.7
                        ELSE 0.0
                      END
                )::double precision AS relevance_score
            FROM broadcasting.live_broadcasts b
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(b."Title", ''))) AS title_norm,
                    public.immutable_unaccent(lower(
                        coalesce(b."SpeakerName", '') || ' ' ||
                        coalesce(b."SeriesName", '') || ' ' ||
                        coalesce(b."ScriptureReference", '') || ' ' ||
                        CASE b."Status"
                            WHEN 'Live' THEN 'en vivo directo transmision streaming'
                            WHEN 'Scheduled' THEN 'proxima transmision en vivo directo'
                            ELSE 'replay grabacion transmision'
                        END
                    )) AS meta_norm,
                    public.immutable_unaccent(lower(coalesce(b."Description", ''))) AS desc_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(b."Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(b."ScriptureReference", '') || ' ' || coalesce(b."SpeakerName", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(b."SeriesName", '') || ' transmision vivo directo')), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(b."Description", ''))), 'C')
                    ) AS search_vector
            ) doc
            WHERE b."Status" IN ('Live', 'Scheduled', 'Ended')
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.meta_norm LIKE p.q_like ESCAPE '\'
                 OR doc.desc_norm LIKE p.q_like ESCAPE '\'
                 OR (
                        p.q_len >= 3 AND (
                            word_similarity(p.q_norm, doc.title_norm) >= 0.34
                         OR word_similarity(p.q_norm, doc.meta_norm) >= 0.36
                        )
                    )
              )
        )
        SELECT
            r."Id",
            r."Slug",
            r."Title",
            r."Description",
            r."SpeakerName",
            r."SeriesName",
            r."ScriptureReference",
            r."Status",
            r."ScheduledStartUtc",
            r."ThumbnailUrl",
            r.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM ranked r
        ORDER BY
            CASE r."Status" WHEN 'Live' THEN 0 WHEN 'Scheduled' THEN 1 ELSE 2 END ASC,
            r.relevance_score DESC,
            r."ScheduledStartUtc" DESC
        LIMIT @limit;
        """;

    private const string SearchDonationsSql = """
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
        funds_ranked AS (
            SELECT
                f."Id",
                'fund'::text AS kind,
                f."Name" AS title,
                f."Description" AS snippet,
                NULLIF(f."ScriptureReference", '') AS scripture_reference,
                NULLIF(f."SuggestedConcept", '') AS suggested_concept,
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + word_similarity(p.q_norm, doc.title_norm) * 2.2
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.5 ELSE 0.0 END
                    + CASE WHEN doc.body_norm LIKE p.q_like ESCAPE '\' THEN 0.8 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM donations.donation_funds f
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(f."Name", '') || ' ' || coalesce(f."SuggestedConcept", ''))) AS title_norm,
                    public.immutable_unaccent(lower(coalesce(f."Description", '') || ' ' || coalesce(f."ScriptureReference", ''))) AS body_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(f."Name", '') || ' ' || coalesce(f."SuggestedConcept", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(f."Description", '') || ' ' || coalesce(f."ScriptureReference", '') || ' ofrenda donacion diezmo')), 'B')
                    ) AS search_vector
            ) doc
            WHERE f."IsActive" = TRUE
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.body_norm LIKE p.q_like ESCAPE '\'
                 OR (p.q_len >= 3 AND word_similarity(p.q_norm, doc.title_norm) >= 0.36)
              )
        ),
        faqs_ranked AS (
            SELECT
                q."Id",
                'faq'::text AS kind,
                q."Question" AS title,
                q."Answer" AS snippet,
                NULL::text AS scripture_reference,
                NULL::text AS suggested_concept,
                (
                    COALESCE(ts_rank_cd(doc.search_vector, p.tsq_web), 0.0) * 3.0
                    + CASE
                        WHEN p.tsq_prefix IS NOT NULL
                            THEN COALESCE(ts_rank_cd(doc.search_vector, p.tsq_prefix), 0.0) * 2.2
                        ELSE 0.0
                      END
                    + word_similarity(p.q_norm, doc.title_norm) * 2.0
                    + CASE WHEN doc.title_norm LIKE p.q_like ESCAPE '\' THEN 1.4 ELSE 0.0 END
                    + CASE WHEN doc.body_norm LIKE p.q_like ESCAPE '\' THEN 0.7 ELSE 0.0 END
                )::double precision AS relevance_score
            FROM donations.donation_faqs q
            CROSS JOIN params p
            CROSS JOIN LATERAL (
                SELECT
                    public.immutable_unaccent(lower(coalesce(q."Question", ''))) AS title_norm,
                    public.immutable_unaccent(lower(coalesce(q."Answer", ''))) AS body_norm,
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(q."Question", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(q."Answer", '') || ' donacion ofrenda')), 'B')
                    ) AS search_vector
            ) doc
            WHERE q."IsActive" = TRUE
              AND (
                    doc.search_vector @@ p.tsq_web
                 OR (p.tsq_prefix IS NOT NULL AND doc.search_vector @@ p.tsq_prefix)
                 OR doc.title_norm LIKE p.q_like ESCAPE '\'
                 OR doc.body_norm LIKE p.q_like ESCAPE '\'
                 OR (p.q_len >= 3 AND word_similarity(p.q_norm, doc.title_norm) >= 0.36)
              )
        ),
        combined AS (
            SELECT * FROM funds_ranked
            UNION ALL
            SELECT * FROM faqs_ranked
        )
        SELECT
            c."Id",
            c.kind,
            c.title,
            c.snippet,
            c.scripture_reference,
            c.suggested_concept,
            c.relevance_score,
            COUNT(*) OVER()::int AS total_count
        FROM combined c
        ORDER BY c.relevance_score DESC, c.kind DESC
        LIMIT @limit;
        """;

    private const string SuggestionsLiveHighlightSql = """
        SELECT "Id", "Slug", "Title", "Status", "ScheduledStartUtc"
        FROM broadcasting.live_broadcasts
        WHERE "Status" IN ('Live', 'Scheduled')
        ORDER BY
            CASE "Status" WHEN 'Live' THEN 0 ELSE 1 END ASC,
            "ScheduledStartUtc" ASC
        LIMIT 1;
        """;

    private const string SuggestionsUpcomingEventsSql = """
        SELECT "Id", "Slug", "Title", "EventDate", "StartTime", "Location"
        FROM events.church_events
        WHERE "Status" = 'Published'
          AND "EventDate" >= CURRENT_DATE
        ORDER BY "IsFeatured" DESC, "EventDate" ASC, "StartTime" ASC
        LIMIT 3;
        """;

    private const string SuggestionsTopicsSql = """
        WITH top_books AS (
            SELECT "BibleBook" AS topic, COUNT(*) AS weight, 1 AS priority
            FROM sermons.sermons
            WHERE "Status" = 'Published' AND btrim(coalesce("BibleBook", '')) <> ''
            GROUP BY "BibleBook"
            ORDER BY COUNT(*) DESC
            LIMIT 4
        ),
        active_series AS (
            SELECT "Title" AS topic, 100 - LEAST("DisplayOrder", 99) AS weight, 2 AS priority
            FROM sermons.sermon_series
            WHERE "Status" = 'Active' AND btrim(coalesce("Title", '')) <> ''
            ORDER BY "DisplayOrder" ASC
            LIMIT 3
        )
        SELECT topic
        FROM (
            SELECT topic, weight, priority FROM top_books
            UNION ALL
            SELECT topic, weight, priority FROM active_series
        ) t
        ORDER BY priority ASC, weight DESC
        LIMIT 6;
        """;

    public async Task<PublicUnifiedSearchResult> SearchAsync(
        string normalizedQuery,
        string? prefixTsQuery,
        PublicSearchScope scope,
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
            var emptySermons = new PublicSearchSectionResult<PublicSermonSearchHitRow>([], 0);
            var emptySeries = new PublicSearchSectionResult<PublicSeriesSearchHitRow>([], 0);
            var emptyEvents = new PublicSearchSectionResult<PublicEventSearchHitRow>([], 0);
            var emptySchedules = new PublicSearchSectionResult<PublicScheduleSearchHitRow>([], 0);
            var emptyBroadcasts = new PublicSearchSectionResult<PublicBroadcastSearchHitRow>([], 0);
            var emptyDonations = new PublicSearchSectionResult<PublicDonationSearchHitRow>([], 0);

            var sectionLimit = scope == PublicSearchScope.All ? Math.Min(limit, 5) : limit;
            var sermonsLimit = scope == PublicSearchScope.All ? limit : limit;

            var sermons = scope is PublicSearchScope.All or PublicSearchScope.Sermons
                ? await ExecuteSermonsAsync(connection, normalizedQuery, prefixTsQuery, sermonsLimit, cancellationToken)
                : emptySermons;

            var series = scope is PublicSearchScope.All or PublicSearchScope.Series
                ? await ExecuteSeriesAsync(connection, normalizedQuery, prefixTsQuery, sectionLimit, cancellationToken)
                : emptySeries;

            var events = scope is PublicSearchScope.All or PublicSearchScope.Events
                ? await ExecuteEventsAsync(connection, normalizedQuery, prefixTsQuery, sectionLimit, cancellationToken)
                : emptyEvents;

            var schedules = scope is PublicSearchScope.All or PublicSearchScope.Schedules
                ? await ExecuteSchedulesAsync(connection, normalizedQuery, prefixTsQuery, sectionLimit, cancellationToken)
                : emptySchedules;

            var broadcasts = scope is PublicSearchScope.All or PublicSearchScope.Broadcasts
                ? await ExecuteBroadcastsAsync(connection, normalizedQuery, prefixTsQuery, sectionLimit, cancellationToken)
                : emptyBroadcasts;

            var donations = scope is PublicSearchScope.All or PublicSearchScope.Donations
                ? await ExecuteDonationsAsync(connection, normalizedQuery, prefixTsQuery, sectionLimit, cancellationToken)
                : emptyDonations;

            return new PublicUnifiedSearchResult(sermons, series, events, schedules, broadcasts, donations);
        }
        finally
        {
            if (shouldClose && connection.State == ConnectionState.Open)
            {
                await connection.CloseAsync();
            }
        }
    }

    public async Task<PublicSearchSuggestionsRow> GetSuggestionsAsync(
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
            PublicSearchLiveHighlightRow? liveHighlight = null;
            await using (var cmd = connection.CreateCommand())
            {
                cmd.CommandText = SuggestionsLiveHighlightSql;
                await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
                if (await reader.ReadAsync(cancellationToken))
                {
                    liveHighlight = new PublicSearchLiveHighlightRow(
                        Id: reader.GetGuid(0),
                        Slug: reader.GetString(1),
                        Title: reader.GetString(2),
                        Status: reader.GetString(3),
                        ScheduledStartUtc: reader.GetFieldValue<DateTimeOffset>(4));
                }
            }

            var upcomingEvents = new List<PublicSearchUpcomingEventRow>(3);
            await using (var cmd = connection.CreateCommand())
            {
                cmd.CommandText = SuggestionsUpcomingEventsSql;
                await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    upcomingEvents.Add(new PublicSearchUpcomingEventRow(
                        Id: reader.GetGuid(0),
                        Slug: reader.GetString(1),
                        Title: reader.GetString(2),
                        EventDate: reader.GetFieldValue<DateOnly>(3),
                        StartTime: reader.GetFieldValue<TimeOnly>(4),
                        Location: reader.GetString(5)));
                }
            }

            var topics = new List<string>(6);
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await using (var cmd = connection.CreateCommand())
            {
                cmd.CommandText = SuggestionsTopicsSql;
                await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    var topic = reader.GetString(0).Trim();
                    if (topic.Length >= 2 && seen.Add(topic))
                    {
                        topics.Add(topic);
                    }
                }
            }

            return new PublicSearchSuggestionsRow(liveHighlight, upcomingEvents, topics);
        }
        finally
        {
            if (shouldClose && connection.State == ConnectionState.Open)
            {
                await connection.CloseAsync();
            }
        }
    }

    private static DbCommand CreateSearchCommand(
        DbConnection connection,
        string sql,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit)
    {
        var command = connection.CreateCommand();
        command.CommandText = sql;
        command.CommandType = CommandType.Text;
        command.Parameters.Add(new NpgsqlParameter("query", NpgsqlDbType.Text) { Value = normalizedQuery });
        command.Parameters.Add(new NpgsqlParameter("prefix_tsquery", NpgsqlDbType.Text) { Value = (object?)prefixTsQuery ?? DBNull.Value });
        command.Parameters.Add(new NpgsqlParameter("limit", NpgsqlDbType.Integer) { Value = limit });
        return command;
    }

    private static async Task<PublicSearchSectionResult<PublicSermonSearchHitRow>> ExecuteSermonsAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchSermonsSql, normalizedQuery, prefixTsQuery, limit);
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

        return new PublicSearchSectionResult<PublicSermonSearchHitRow>(items, totalCount);
    }

    private static async Task<PublicSearchSectionResult<PublicSeriesSearchHitRow>> ExecuteSeriesAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchSeriesSql, normalizedQuery, prefixTsQuery, limit);
        var items = new List<PublicSeriesSearchHitRow>(limit);
        var totalCount = 0;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            if (items.Count == 0)
            {
                totalCount = reader.GetInt32(9);
            }

            items.Add(new PublicSeriesSearchHitRow(
                Id: reader.GetGuid(0),
                Slug: reader.GetString(1),
                Title: reader.GetString(2),
                Description: reader.GetString(3),
                ScriptureRange: reader.GetString(4),
                CoverImageUrl: reader.IsDBNull(5) ? null : reader.GetString(5),
                Status: reader.GetString(6),
                PublishedSermonCount: reader.GetInt32(7),
                RelevanceScore: reader.GetDouble(8)));
        }

        return new PublicSearchSectionResult<PublicSeriesSearchHitRow>(items, totalCount);
    }

    private static async Task<PublicSearchSectionResult<PublicEventSearchHitRow>> ExecuteEventsAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchEventsSql, normalizedQuery, prefixTsQuery, limit);
        var items = new List<PublicEventSearchHitRow>(limit);
        var totalCount = 0;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            if (items.Count == 0)
            {
                totalCount = reader.GetInt32(12);
            }

            items.Add(new PublicEventSearchHitRow(
                Id: reader.GetGuid(0),
                Slug: reader.GetString(1),
                Title: reader.GetString(2),
                Description: reader.GetString(3),
                EventDate: reader.GetFieldValue<DateOnly>(4),
                StartTime: reader.GetFieldValue<TimeOnly>(5),
                EndTime: reader.IsDBNull(6) ? null : reader.GetFieldValue<TimeOnly>(6),
                Location: reader.GetString(7),
                ImageUrl: reader.GetString(8),
                IsFeatured: reader.GetBoolean(9),
                IsUpcoming: reader.GetBoolean(10),
                RelevanceScore: reader.GetDouble(11)));
        }

        return new PublicSearchSectionResult<PublicEventSearchHitRow>(items, totalCount);
    }

    private static async Task<PublicSearchSectionResult<PublicScheduleSearchHitRow>> ExecuteSchedulesAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchSchedulesSql, normalizedQuery, prefixTsQuery, limit);
        var items = new List<PublicScheduleSearchHitRow>(limit);
        var totalCount = 0;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            if (items.Count == 0)
            {
                totalCount = reader.GetInt32(12);
            }

            items.Add(new PublicScheduleSearchHitRow(
                Id: reader.GetGuid(0),
                Title: reader.GetString(1),
                Badge: reader.GetString(2),
                Description: reader.GetString(3),
                DayOfWeek: reader.GetInt32(4),
                StartTime: reader.GetFieldValue<TimeOnly>(5),
                EndTime: reader.IsDBNull(6) ? null : reader.GetFieldValue<TimeOnly>(6),
                Modality: reader.GetString(7),
                Location: reader.GetString(8),
                AudienceNote: reader.GetString(9),
                IsLiveStreamed: reader.GetBoolean(10),
                RelevanceScore: reader.GetDouble(11)));
        }

        return new PublicSearchSectionResult<PublicScheduleSearchHitRow>(items, totalCount);
    }

    private static async Task<PublicSearchSectionResult<PublicBroadcastSearchHitRow>> ExecuteBroadcastsAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchBroadcastsSql, normalizedQuery, prefixTsQuery, limit);
        var items = new List<PublicBroadcastSearchHitRow>(limit);
        var totalCount = 0;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            if (items.Count == 0)
            {
                totalCount = reader.GetInt32(11);
            }

            items.Add(new PublicBroadcastSearchHitRow(
                Id: reader.GetGuid(0),
                Slug: reader.GetString(1),
                Title: reader.GetString(2),
                Description: reader.GetString(3),
                SpeakerName: reader.GetString(4),
                SeriesName: reader.GetString(5),
                ScriptureReference: reader.GetString(6),
                Status: reader.GetString(7),
                ScheduledStartUtc: reader.GetFieldValue<DateTimeOffset>(8),
                ThumbnailUrl: reader.IsDBNull(9) ? null : reader.GetString(9),
                RelevanceScore: reader.GetDouble(10)));
        }

        return new PublicSearchSectionResult<PublicBroadcastSearchHitRow>(items, totalCount);
    }

    private static async Task<PublicSearchSectionResult<PublicDonationSearchHitRow>> ExecuteDonationsAsync(
        DbConnection connection,
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken)
    {
        await using var command = CreateSearchCommand(connection, SearchDonationsSql, normalizedQuery, prefixTsQuery, limit);
        var items = new List<PublicDonationSearchHitRow>(limit);
        var totalCount = 0;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            if (items.Count == 0)
            {
                totalCount = reader.GetInt32(7);
            }

            items.Add(new PublicDonationSearchHitRow(
                Id: reader.GetGuid(0),
                Kind: reader.GetString(1),
                Title: reader.GetString(2),
                Snippet: reader.GetString(3),
                ScriptureReference: reader.IsDBNull(4) ? null : reader.GetString(4),
                SuggestedConcept: reader.IsDBNull(5) ? null : reader.GetString(5),
                RelevanceScore: reader.GetDouble(6)));
        }

        return new PublicSearchSectionResult<PublicDonationSearchHitRow>(items, totalCount);
    }
}
