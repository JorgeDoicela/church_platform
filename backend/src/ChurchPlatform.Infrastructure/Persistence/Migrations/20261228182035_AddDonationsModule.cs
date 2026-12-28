using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddDonationsModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "donations");

            migrationBuilder.CreateTable(
                name: "donation_channels",
                schema: "donations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChannelType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    BankName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    AccountType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    AccountNumber = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    AccountHolderName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    AccountHolderDocument = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    CurrencyCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    QrImageUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ExternalUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Instructions = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    IsPrimary = table.Column<bool>(type: "boolean", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_donation_channels", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "donation_faqs",
                schema: "donations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Question = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Answer = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_donation_faqs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "donation_funds",
                schema: "donations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Name = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ScriptureReference = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    SuggestedConcept = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_donation_funds", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_donation_channels_IsActive_IsPrimary_DisplayOrder",
                schema: "donations",
                table: "donation_channels",
                columns: new[] { "IsActive", "IsPrimary", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_channels_MinistryId_DisplayOrder",
                schema: "donations",
                table: "donation_channels",
                columns: new[] { "MinistryId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_faqs_IsActive_DisplayOrder",
                schema: "donations",
                table: "donation_faqs",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_faqs_MinistryId_DisplayOrder",
                schema: "donations",
                table: "donation_faqs",
                columns: new[] { "MinistryId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_funds_IsActive_DisplayOrder",
                schema: "donations",
                table: "donation_funds",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_funds_MinistryId_DisplayOrder",
                schema: "donations",
                table: "donation_funds",
                columns: new[] { "MinistryId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_donation_funds_Slug",
                schema: "donations",
                table: "donation_funds",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "donation_channels",
                schema: "donations");

            migrationBuilder.DropTable(
                name: "donation_faqs",
                schema: "donations");

            migrationBuilder.DropTable(
                name: "donation_funds",
                schema: "donations");
        }
    }
}
