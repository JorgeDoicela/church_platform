using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddScheduleIsLiveStreamed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsLiveStreamed",
                schema: "schedules",
                table: "service_schedules",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("""
                UPDATE schedules.service_schedules
                SET "IsLiveStreamed" = TRUE
                WHERE ("DayOfWeek" = 0 AND "StartTime" = TIME '08:00:00')
                   OR ("DayOfWeek" = 3 AND "StartTime" = TIME '18:30:00');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsLiveStreamed",
                schema: "schedules",
                table: "service_schedules");
        }
    }
}
