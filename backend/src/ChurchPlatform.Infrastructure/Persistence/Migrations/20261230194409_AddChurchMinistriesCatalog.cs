using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddChurchMinistriesCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "ministries");

            migrationBuilder.CreateTable(
                name: "church_ministries",
                schema: "ministries",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Slug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    ScheduleHint = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    Description = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                    ImageUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ImageAlt = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    ImagePosition = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_church_ministries", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_church_ministries_IsActive_DisplayOrder",
                schema: "ministries",
                table: "church_ministries",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_church_ministries_MinistryId_IsActive_DisplayOrder",
                schema: "ministries",
                table: "church_ministries",
                columns: new[] { "MinistryId", "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_church_ministries_Slug",
                schema: "ministries",
                table: "church_ministries",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "church_ministries",
                schema: "ministries");
        }
    }
}
