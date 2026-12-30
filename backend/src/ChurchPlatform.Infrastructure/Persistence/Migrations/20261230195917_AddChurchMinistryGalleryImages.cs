using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddChurchMinistryGalleryImages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "GalleryImagesJson",
                schema: "ministries",
                table: "church_ministries",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'[]'::jsonb");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "GalleryImagesJson",
                schema: "ministries",
                table: "church_ministries");
        }
    }
}
