using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Shop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddProductVideoCompatibilityAndAccessories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Compatibility",
                table: "ProductTranslations",
                type: "nvarchar(max)",
                maxLength: 5000,
                nullable: false,
                defaultValue: "",
                collation: "Latin1_General_100_CI_AS");

            migrationBuilder.AddColumn<string>(
                name: "YouTubeVideoId",
                table: "Products",
                type: "varchar(11)",
                unicode: false,
                maxLength: 11,
                nullable: true,
                collation: "Latin1_General_100_CI_AS");

            migrationBuilder.CreateTable(
                name: "ProductAccessories",
                columns: table => new
                {
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    AccessoryId = table.Column<int>(type: "int", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductAccessories", x => new { x.ProductId, x.AccessoryId });
                    table.CheckConstraint("CK_ProductAccessories_NotSelf", "[ProductId] <> [AccessoryId]");
                    table.ForeignKey(
                        name: "FK_ProductAccessories_Products_AccessoryId",
                        column: x => x.AccessoryId,
                        principalTable: "Products",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ProductAccessories_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProductAccessories_AccessoryId",
                table: "ProductAccessories",
                column: "AccessoryId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProductAccessories");

            migrationBuilder.DropColumn(
                name: "Compatibility",
                table: "ProductTranslations");

            migrationBuilder.DropColumn(
                name: "YouTubeVideoId",
                table: "Products");
        }
    }
}
