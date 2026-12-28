using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPublicSearchIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA public;
                CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA public;

                CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
                RETURNS text
                LANGUAGE sql
                IMMUTABLE PARALLEL SAFE STRICT
                AS $$
                    SELECT public.unaccent('public.unaccent', $1);
                $$;

                CREATE INDEX IF NOT EXISTS ix_sermons_search_tsv
                ON sermons.sermons
                USING gin (
                    (
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Title", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("ScriptureReference", '') || ' ' || coalesce("BibleBook", ''))), 'A') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("SpeakerName", ''))), 'B') ||
                        setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce("Summary", '') || ' ' || coalesce("KeyQuote", ''))), 'C')
                    )
                );

                CREATE INDEX IF NOT EXISTS ix_sermons_search_title_trgm
                ON sermons.sermons
                USING gin (public.immutable_unaccent(lower(coalesce("Title", ''))) gin_trgm_ops);

                CREATE INDEX IF NOT EXISTS ix_sermons_search_meta_trgm
                ON sermons.sermons
                USING gin (
                    public.immutable_unaccent(lower(
                        coalesce("SpeakerName", '') || ' ' ||
                        coalesce("ScriptureReference", '') || ' ' ||
                        coalesce("BibleBook", '')
                    )) gin_trgm_ops
                );

                CREATE INDEX IF NOT EXISTS ix_sermon_series_title_trgm
                ON sermons.sermon_series
                USING gin (public.immutable_unaccent(lower(coalesce("Title", ''))) gin_trgm_ops);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP INDEX IF EXISTS sermons.ix_sermon_series_title_trgm;
                DROP INDEX IF EXISTS sermons.ix_sermons_search_meta_trgm;
                DROP INDEX IF EXISTS sermons.ix_sermons_search_title_trgm;
                DROP INDEX IF EXISTS sermons.ix_sermons_search_tsv;
                DROP FUNCTION IF EXISTS public.immutable_unaccent(text);
                """);
        }
    }
}
