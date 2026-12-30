using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddDonationChannelPublicVisibility : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "show_account_type",
                schema: "donations",
                table: "donation_channels",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_bank_name",
                schema: "donations",
                table: "donation_channels",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_channel_type",
                schema: "donations",
                table: "donation_channels",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_currency",
                schema: "donations",
                table: "donation_channels",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_primary_badge",
                schema: "donations",
                table: "donation_channels",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "show_account_type",
                schema: "donations",
                table: "donation_channels");

            migrationBuilder.DropColumn(
                name: "show_bank_name",
                schema: "donations",
                table: "donation_channels");

            migrationBuilder.DropColumn(
                name: "show_channel_type",
                schema: "donations",
                table: "donation_channels");

            migrationBuilder.DropColumn(
                name: "show_currency",
                schema: "donations",
                table: "donation_channels");

            migrationBuilder.DropColumn(
                name: "show_primary_badge",
                schema: "donations",
                table: "donation_channels");
        }
    }
}
