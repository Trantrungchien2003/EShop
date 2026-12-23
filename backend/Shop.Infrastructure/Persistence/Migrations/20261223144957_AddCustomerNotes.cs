using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Shop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCustomerNotes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CustomerNotes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Phone = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true, collation: "Latin1_General_100_CI_AS"),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true, collation: "Latin1_General_100_CI_AS"),
                    Text = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false, collation: "Latin1_General_100_CI_AS"),
                    FollowUpOn = table.Column<DateOnly>(type: "date", nullable: true),
                    FollowUpDoneAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    CreatedByUserId = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Version = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CustomerNotes", x => x.Id);
                    table.CheckConstraint("CK_CustomerNotes_Contact", "([Phone] IS NULL AND [Email] IS NOT NULL) OR ([Phone] IS NOT NULL AND [Email] IS NULL)");
                    table.CheckConstraint("CK_CustomerNotes_Done", "[FollowUpDoneAt] IS NULL OR [FollowUpOn] IS NOT NULL");
                    table.CheckConstraint("CK_CustomerNotes_Text", "LEN([Text]) > 0");
                    table.ForeignKey(
                        name: "FK_CustomerNotes_Users_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CustomerNotes_CreatedByUserId",
                table: "CustomerNotes",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_CustomerNotes_Email",
                table: "CustomerNotes",
                column: "Email");

            migrationBuilder.CreateIndex(
                name: "IX_CustomerNotes_FollowUpOn_FollowUpDoneAt",
                table: "CustomerNotes",
                columns: new[] { "FollowUpOn", "FollowUpDoneAt" });

            migrationBuilder.CreateIndex(
                name: "IX_CustomerNotes_Phone",
                table: "CustomerNotes",
                column: "Phone");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CustomerNotes");
        }
    }
}
