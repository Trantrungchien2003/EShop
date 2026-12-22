using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Shop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLeadDetailsAndOrderHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "Amount",
                table: "OrderLogs",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Kind",
                table: "OrderLogs",
                type: "varchar(20)",
                unicode: false,
                maxLength: 20,
                nullable: false,
                defaultValue: "Status");

            migrationBuilder.AlterColumn<string>(
                name: "Phone",
                table: "Leads",
                type: "varchar(20)",
                unicode: false,
                maxLength: 20,
                nullable: true,
                collation: "Latin1_General_100_CI_AS",
                oldClrType: typeof(string),
                oldType: "varchar(20)",
                oldUnicode: false,
                oldMaxLength: 20,
                oldCollation: "Latin1_General_100_CI_AS");

            migrationBuilder.AddColumn<string>(
                name: "CountryCode",
                table: "Leads",
                type: "char(2)",
                unicode: false,
                fixedLength: true,
                maxLength: 2,
                nullable: false,
                defaultValue: "VN",
                collation: "Latin1_General_100_CI_AS");

            migrationBuilder.AddColumn<string>(
                name: "Email",
                table: "Leads",
                type: "nvarchar(254)",
                maxLength: 254,
                nullable: true,
                collation: "Latin1_General_100_CI_AS");

            migrationBuilder.AddColumn<string>(
                name: "Language",
                table: "Leads",
                type: "char(2)",
                unicode: false,
                fixedLength: true,
                maxLength: 2,
                nullable: false,
                defaultValue: "vi");

            migrationBuilder.AddColumn<int>(
                name: "Quantity",
                table: "Leads",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "RequestId",
                table: "Leads",
                type: "uniqueidentifier",
                nullable: false,
                // Leads saved before this migration each need their own value for the unique index.
                defaultValueSql: "NEWID()");

            migrationBuilder.AddColumn<string>(
                name: "StaffNote",
                table: "Leads",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true,
                collation: "Latin1_General_100_CI_AS");

            migrationBuilder.AddColumn<byte[]>(
                name: "Version",
                table: "Leads",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.CreateIndex(
                name: "IX_Leads_RequestId",
                table: "Leads",
                column: "RequestId",
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Leads_Contact",
                table: "Leads",
                sql: "[Phone] IS NOT NULL OR [Email] IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Leads_Quantity",
                table: "Leads",
                sql: "[Quantity] IS NULL OR [Quantity] > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Leads_RequestId",
                table: "Leads");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Leads_Contact",
                table: "Leads");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Leads_Quantity",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Amount",
                table: "OrderLogs");

            migrationBuilder.DropColumn(
                name: "Kind",
                table: "OrderLogs");

            migrationBuilder.DropColumn(
                name: "CountryCode",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Email",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Language",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Quantity",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "RequestId",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "StaffNote",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "Leads");

            migrationBuilder.AlterColumn<string>(
                name: "Phone",
                table: "Leads",
                type: "varchar(20)",
                unicode: false,
                maxLength: 20,
                nullable: false,
                defaultValue: "",
                collation: "Latin1_General_100_CI_AS",
                oldClrType: typeof(string),
                oldType: "varchar(20)",
                oldUnicode: false,
                oldMaxLength: 20,
                oldNullable: true,
                oldCollation: "Latin1_General_100_CI_AS");
        }
    }
}
