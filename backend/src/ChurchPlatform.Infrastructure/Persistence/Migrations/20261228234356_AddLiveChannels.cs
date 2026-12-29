using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLiveChannels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "live_channels",
                schema: "broadcasting",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Platform = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Label = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    ChannelUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_live_channels", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_live_channels_IsActive_DisplayOrder",
                schema: "broadcasting",
                table: "live_channels",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_live_channels_MinistryId_Platform",
                schema: "broadcasting",
                table: "live_channels",
                columns: new[] { "MinistryId", "Platform" },
                unique: true);

            migrationBuilder.Sql("""
                INSERT INTO broadcasting.live_channels ("Id", "MinistryId", "Platform", "Label", "ChannelUrl", "IsActive", "DisplayOrder", "CreatedAtUtc")
                SELECT gen_random_uuid(), m."Id", v.platform, v.label, v.url, TRUE, v.ord, NOW() AT TIME ZONE 'UTC'
                FROM identity.ministries m
                CROSS JOIN (VALUES
                    ('YouTube', 'YouTube', 'https://www.youtube.com/@ibss-ecuador/live', 1),
                    ('Facebook', 'Facebook', 'https://www.facebook.com/IBSoberanoSenor/live', 2),
                    ('TikTok', 'TikTok', 'https://www.tiktok.com/@ibss_ecuador', 3)
                ) AS v(platform, label, url, ord)
                WHERE m."Code" = 'communications'
                ON CONFLICT ("MinistryId", "Platform") DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "live_channels",
                schema: "broadcasting");
        }
    }
}
