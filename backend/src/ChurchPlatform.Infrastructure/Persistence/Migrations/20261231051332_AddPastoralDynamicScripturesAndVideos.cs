using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPastoralDynamicScripturesAndVideos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "care_videos",
                schema: "pastoral",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    Description = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: true),
                    Category = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    RelatedGuideSlug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: true),
                    Platform = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    OriginalUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    NormalizedUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    EmbedUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ExternalVideoId = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    SupportsEmbed = table.Column<bool>(type: "boolean", nullable: false),
                    IsVertical = table.Column<bool>(type: "boolean", nullable: false),
                    ThumbnailUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    SpeakerName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    DurationLabel = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    IsFeatured = table.Column<bool>(type: "boolean", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_care_videos", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "scripture_topics",
                schema: "pastoral",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Label = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Intro = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                    RelatedGuideSlug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_scripture_topics", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "scripture_cards",
                schema: "pastoral",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TopicId = table.Column<Guid>(type: "uuid", nullable: false),
                    Reference = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    VerseText = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: false),
                    Reflection = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                    Prayer = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_scripture_cards", x => x.Id);
                    table.ForeignKey(
                        name: "FK_scripture_cards_scripture_topics_TopicId",
                        column: x => x.TopicId,
                        principalSchema: "pastoral",
                        principalTable: "scripture_topics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_care_videos_Category_IsActive",
                schema: "pastoral",
                table: "care_videos",
                columns: new[] { "Category", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_care_videos_IsActive_IsFeatured_DisplayOrder",
                schema: "pastoral",
                table: "care_videos",
                columns: new[] { "IsActive", "IsFeatured", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_care_videos_RelatedGuideSlug",
                schema: "pastoral",
                table: "care_videos",
                column: "RelatedGuideSlug");

            migrationBuilder.CreateIndex(
                name: "IX_scripture_cards_TopicId_IsActive_DisplayOrder",
                schema: "pastoral",
                table: "scripture_cards",
                columns: new[] { "TopicId", "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_scripture_topics_IsActive_DisplayOrder",
                schema: "pastoral",
                table: "scripture_topics",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_scripture_topics_Slug",
                schema: "pastoral",
                table: "scripture_topics",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "care_videos",
                schema: "pastoral");

            migrationBuilder.DropTable(
                name: "scripture_cards",
                schema: "pastoral");

            migrationBuilder.DropTable(
                name: "scripture_topics",
                schema: "pastoral");
        }
    }
}
