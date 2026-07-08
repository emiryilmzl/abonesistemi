using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Domain.Entities;

namespace SubscriptionCommerce.Infrastructure.Services;

internal static class ServiceHelpers
{
    public static CategoryDto ToDto(this Category x) => new(x.Id, x.Name, x.Description, x.IsActive);
    public static ProductDto ToDto(this Product x) => new(x.Id, x.Name, x.Description, x.CategoryId, x.Category?.Name ?? string.Empty, x.ImageUrl, x.Price, x.StockStatus, x.StockQuantity, x.IsActive, x.Weight, x.VolumeWeight, x.IsAvailableForSubscription, x.IsFeatured);
    public static SubscriptionPlanDto ToDto(this SubscriptionPlan x) => new(x.Id, x.Name, x.Description, x.MonthlyPrice, x.YearlyPrice, x.YearlyDiscountPercentage, x.MinimumProductCount, x.MinimumCartAmount, x.IsActive);
    public static PaymentDto ToDto(this Payment x) => new(x.Id, x.SubscriptionId, x.OrderId, x.Amount, x.Currency, x.Status, x.PaymentType, x.Provider, x.ProviderPaymentId, x.ProviderConversationId, x.ProviderToken, x.CreatedAt, x.PaidAt, x.FailureReason);
    public static SavedCardDto ToDto(this SavedCard x) => new(x.Id, x.Provider, x.CardAlias, x.BinNumber, x.LastFourDigits, x.CardBrand, x.IsDefault, x.CreatedAt);
    public static DiscountCodeDto ToDto(this DiscountCode x) => new(x.Id, x.Code, x.Description, x.DiscountType, x.Value, x.MinimumCartAmount, x.UsageLimit, x.UsageLimitPerUser, x.StartsAt, x.EndsAt, x.IsActive, x.Applicability);

    public static SubscriptionDto ToDto(this Subscription x) => new(
        x.Id,
        x.Plan?.Name ?? string.Empty,
        x.BillingPeriod,
        x.Status,
        x.RenewalDate,
        x.CancelledAt,
        x.CancelReason,
        x.Items.Select(i => new SubscriptionItemDto(i.ProductId, i.Product?.Name ?? string.Empty, i.Quantity, i.Product?.Price ?? 0)).ToList());

    public static OrderDto ToDto(this Order x) => new(
        x.Id,
        x.OrderNumber,
        x.Status,
        x.Subtotal,
        x.DiscountAmount,
        x.Total,
        x.DiscountCodeText,
        x.CreatedAt,
        x.Items.Select(i => new OrderItemDto(i.ProductName, i.UnitPrice, i.Quantity)).ToList(),
        x.Shipment is null ? null : new ShipmentDto(x.Shipment.Carrier, x.Shipment.TrackingNumber, x.Shipment.TrackingUrl, x.Shipment.ShippedAt, x.Shipment.DeliveredAt));

    public static IQueryable<Order> WithDetails(this IQueryable<Order> query) =>
        query.Include(x => x.Items).Include(x => x.Shipment).Include(x => x.Address).Include(x => x.Payment).Include(x => x.Subscription).ThenInclude(s => s!.Plan);
}
