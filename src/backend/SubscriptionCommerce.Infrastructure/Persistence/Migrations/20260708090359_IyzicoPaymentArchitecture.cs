using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SubscriptionCommerce.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class IyzicoPaymentArchitecture : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<decimal>(
                name: "NextPaymentAmount",
                table: "Subscriptions",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "numeric",
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CancelReason",
                table: "Subscriptions",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CancelledAt",
                table: "Subscriptions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProviderSubscriptionReference",
                table: "Subscriptions",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SavedCardId",
                table: "Subscriptions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountRateSnapshot",
                table: "SubscriptionItems",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "FinalUnitPriceSnapshot",
                table: "SubscriptionItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProductNameSnapshot",
                table: "SubscriptionItems",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "UnitPriceSnapshot",
                table: "SubscriptionItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BinNumber",
                table: "SavedCards",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDefault",
                table: "SavedCards",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "PaymentType",
                table: "Payments",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.UpdateData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: new Guid("20000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2890));

            migrationBuilder.UpdateData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: new Guid("20000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2900));

            migrationBuilder.UpdateData(
                table: "DiscountCodes",
                keyColumn: "Id",
                keyValue: new Guid("50000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2980));

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: new Guid("30000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2920));

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: new Guid("30000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2930));

            migrationBuilder.UpdateData(
                table: "SubscriptionPlans",
                keyColumn: "Id",
                keyValue: new Guid("40000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2950));

            migrationBuilder.UpdateData(
                table: "SubscriptionPlans",
                keyColumn: "Id",
                keyValue: new Guid("40000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 8, 9, 3, 59, 203, DateTimeKind.Utc).AddTicks(2950));

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_SavedCardId",
                table: "Subscriptions",
                column: "SavedCardId");

            migrationBuilder.AddForeignKey(
                name: "FK_Subscriptions_SavedCards_SavedCardId",
                table: "Subscriptions",
                column: "SavedCardId",
                principalTable: "SavedCards",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Subscriptions_SavedCards_SavedCardId",
                table: "Subscriptions");

            migrationBuilder.DropIndex(
                name: "IX_Subscriptions_SavedCardId",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "CancelReason",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "CancelledAt",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "ProviderSubscriptionReference",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "SavedCardId",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "DiscountRateSnapshot",
                table: "SubscriptionItems");

            migrationBuilder.DropColumn(
                name: "FinalUnitPriceSnapshot",
                table: "SubscriptionItems");

            migrationBuilder.DropColumn(
                name: "ProductNameSnapshot",
                table: "SubscriptionItems");

            migrationBuilder.DropColumn(
                name: "UnitPriceSnapshot",
                table: "SubscriptionItems");

            migrationBuilder.DropColumn(
                name: "BinNumber",
                table: "SavedCards");

            migrationBuilder.DropColumn(
                name: "IsDefault",
                table: "SavedCards");

            migrationBuilder.DropColumn(
                name: "PaymentType",
                table: "Payments");

            migrationBuilder.AlterColumn<decimal>(
                name: "NextPaymentAmount",
                table: "Subscriptions",
                type: "numeric",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "numeric(18,2)",
                oldPrecision: 18,
                oldScale: 2,
                oldNullable: true);

            migrationBuilder.UpdateData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: new Guid("20000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(400));

            migrationBuilder.UpdateData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: new Guid("20000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(410));

            migrationBuilder.UpdateData(
                table: "DiscountCodes",
                keyColumn: "Id",
                keyValue: new Guid("50000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(490));

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: new Guid("30000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(430));

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: new Guid("30000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(440));

            migrationBuilder.UpdateData(
                table: "SubscriptionPlans",
                keyColumn: "Id",
                keyValue: new Guid("40000000-0000-0000-0000-000000000001"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(460));

            migrationBuilder.UpdateData(
                table: "SubscriptionPlans",
                keyColumn: "Id",
                keyValue: new Guid("40000000-0000-0000-0000-000000000002"),
                column: "CreatedAt",
                value: new DateTime(2026, 7, 6, 18, 51, 41, 20, DateTimeKind.Utc).AddTicks(460));
        }
    }
}
