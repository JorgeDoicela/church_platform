using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPastoralCareModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "pastoral");

            migrationBuilder.CreateTable(
                name: "care_guides",
                schema: "pastoral",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Slug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    Title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    Subtitle = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: true),
                    Category = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    Summary = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    ContentMarkdown = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: false),
                    AnchorScripturesJson = table.Column<string>(type: "jsonb", nullable: false),
                    GuidedPrayer = table.Column<string>(type: "character varying(2500)", maxLength: 2500, nullable: true),
                    RelatedSermonIdsJson = table.Column<string>(type: "jsonb", nullable: false),
                    IsFeatured = table.Column<bool>(type: "boolean", nullable: false),
                    IsCrisisTopic = table.Column<bool>(type: "boolean", nullable: false),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_care_guides", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "care_requests",
                schema: "pastoral",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    RequestType = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    TopicSlug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: true),
                    RequesterName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    IsAnonymous = table.Column<bool>(type: "boolean", nullable: false),
                    PreferredContactMethod = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    ContactValue = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    Message = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: false),
                    UrgencyLevel = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    AssignedUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    InternalNotes = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    ReviewedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_care_requests", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_care_guides_MinistryId_Category_DisplayOrder",
                schema: "pastoral",
                table: "care_guides",
                columns: new[] { "MinistryId", "Category", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_care_guides_Slug",
                schema: "pastoral",
                table: "care_guides",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_care_guides_Status_DisplayOrder",
                schema: "pastoral",
                table: "care_guides",
                columns: new[] { "Status", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_care_requests_MinistryId_RequestType_CreatedAtUtc",
                schema: "pastoral",
                table: "care_requests",
                columns: new[] { "MinistryId", "RequestType", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_care_requests_MinistryId_Status_UrgencyLevel_CreatedAtUtc",
                schema: "pastoral",
                table: "care_requests",
                columns: new[] { "MinistryId", "Status", "UrgencyLevel", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "care_guides",
                schema: "pastoral");

            migrationBuilder.DropTable(
                name: "care_requests",
                schema: "pastoral");
        }
    }
}
