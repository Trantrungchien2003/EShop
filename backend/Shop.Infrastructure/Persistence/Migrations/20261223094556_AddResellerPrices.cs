using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Shop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddResellerPrices : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ResellerLevel",
                table: "Users",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ResellerLevel",
                table: "OrderItems",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ProductResellerPrices",
                columns: table => new
                {
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    CurrencyCode = table.Column<string>(type: "char(3)", unicode: false, fixedLength: true, maxLength: 3, nullable: false),
                    Level = table.Column<int>(type: "int", nullable: false),
                    Price = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductResellerPrices", x => new { x.ProductId, x.Level, x.CurrencyCode });
                    table.CheckConstraint("CK_ProductResellerPrices_Price", "[Price] > 0 AND [Level] BETWEEN 1 AND 3");
                    table.ForeignKey(
                        name: "FK_ProductResellerPrices_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.AddCheckConstraint(
                name: "CK_Users_ResellerLevel",
                table: "Users",
                sql: "[ResellerLevel] BETWEEN 1 AND 3");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProductResellerPrices");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Users_ResellerLevel",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ResellerLevel",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ResellerLevel",
                table: "OrderItems");
        }
    }
}
