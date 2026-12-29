using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ExpandPublicSearchIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE INDEX IF NOT EXISTS ix_sermon_series_search_tsv
                ON sermons.sermon_series
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("ScriptureRange", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Description", ''))), 'B')
                    )
                );

                CREATE INDEX IF NOT EXISTS ix_church_events_search_tsv
                ON events.church_events
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Location", ''))), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Description", ''))), 'C')
                    )
                );

                CREATE INDEX IF NOT EXISTS ix_church_events_title_trgm
                ON events.church_events
                USING gin (public.immutable_unaccent(lower(coalesce("Title", ''))) gin_trgm_ops);

                CREATE INDEX IF NOT EXISTS ix_service_schedules_title_trgm
                ON schedules.service_schedules
                USING gin (public.immutable_unaccent(lower(coalesce("Title", '') || ' ' || coalesce("Badge", ''))) gin_trgm_ops);

                CREATE INDEX IF NOT EXISTS ix_live_broadcasts_search_tsv
                ON broadcasting.live_broadcasts
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("ScriptureReference", '') || ' ' || coalesce("SpeakerName", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("SeriesName", '') || ' transmision vivo directo')), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Description", ''))), 'C')
                    )
                );

                CREATE INDEX IF NOT EXISTS ix_live_broadcasts_title_trgm
                ON broadcasting.live_broadcasts
                USING gin (public.immutable_unaccent(lower(coalesce("Title", ''))) gin_trgm_ops);

                CREATE INDEX IF NOT EXISTS ix_donation_funds_search_tsv
                ON donations.donation_funds
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Name", '') || ' ' || coalesce("SuggestedConcept", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Description", '') || ' ' || coalesce("ScriptureReference", '') || ' ofrenda donacion diezmo')), 'B')
                    )
                );

                CREATE INDEX IF NOT EXISTS ix_donation_faqs_search_tsv
                ON donations.donation_faqs
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Question", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Answer", '') || ' donacion ofrenda')), 'B')
                    )
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP INDEX IF EXISTS donations.ix_donation_faqs_search_tsv;
                DROP INDEX IF EXISTS donations.ix_donation_funds_search_tsv;
                DROP INDEX IF EXISTS broadcasting.ix_live_broadcasts_title_trgm;
                DROP INDEX IF EXISTS broadcasting.ix_live_broadcasts_search_tsv;
                DROP INDEX IF EXISTS schedules.ix_service_schedules_title_trgm;
                DROP INDEX IF EXISTS events.ix_church_events_title_trgm;
                DROP INDEX IF EXISTS events.ix_church_events_search_tsv;
                DROP INDEX IF EXISTS sermons.ix_sermon_series_search_tsv;
                """);
        }
    }
}
