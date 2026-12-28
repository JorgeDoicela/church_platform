using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddFeaturedQuotes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "featured_quotes",
                schema: "communications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Heading = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    QuoteText = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    Attribution = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_featured_quotes", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_featured_quotes_IsActive",
                schema: "communications",
                table: "featured_quotes",
                column: "IsActive");

            migrationBuilder.CreateIndex(
                name: "IX_featured_quotes_MinistryId_IsActive",
                schema: "communications",
                table: "featured_quotes",
                columns: new[] { "MinistryId", "IsActive" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "featured_quotes",
                schema: "communications");
        }
    }
}
