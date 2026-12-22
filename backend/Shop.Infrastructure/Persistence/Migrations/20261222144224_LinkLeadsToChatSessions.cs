using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Shop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class LinkLeadsToChatSessions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ChatSessionId",
                table: "Leads",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Number",
                table: "ChatSessions",
                type: "int",
                nullable: false)
                .Annotation("SqlServer:Identity", "1, 1");

            migrationBuilder.CreateIndex(
                name: "IX_Leads_ChatSessionId",
                table: "Leads",
                column: "ChatSessionId");

            migrationBuilder.CreateIndex(
                name: "IX_ChatSessions_Number",
                table: "ChatSessions",
                column: "Number",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Leads_ChatSessions_ChatSessionId",
                table: "Leads",
                column: "ChatSessionId",
                principalTable: "ChatSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Leads_ChatSessions_ChatSessionId",
                table: "Leads");

            migrationBuilder.DropIndex(
                name: "IX_Leads_ChatSessionId",
                table: "Leads");

            migrationBuilder.DropIndex(
                name: "IX_ChatSessions_Number",
                table: "ChatSessions");

            migrationBuilder.DropColumn(
                name: "ChatSessionId",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Number",
                table: "ChatSessions");
        }
    }
}
