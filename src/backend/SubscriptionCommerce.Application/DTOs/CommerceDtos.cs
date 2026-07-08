using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Application.DTOs;

public record AddressDto(Guid Id, string Title, string ContactName, string Line1, string? Line2, string District, string City, string Country, string PostalCode, string PhoneNumber, bool IsDefault);
public record AddressUpsertRequest(string Title, string ContactName, string Line1, string? Line2, string District, string City, string Country, string PostalCode, string PhoneNumber, bool IsDefault);

public record SubscriptionItemRequest(Guid ProductId, int Quantity);
public record StartSubscriptionRequest(Guid PlanId, Guid AddressId, BillingPeriod BillingPeriod, IReadOnlyList<SubscriptionItemRequest> Items, string? DiscountCode, string? CardToken, bool SaveCard = false);
public record UpdateSubscriptionItemsRequest(IReadOnlyList<SubscriptionItemRequest> Items);
public record SubscriptionItemDto(Guid ProductId, string ProductName, int Quantity, decimal UnitPrice);
public record SubscriptionDto(Guid Id, string PlanName, BillingPeriod BillingPeriod, SubscriptionStatus Status, DateTime RenewalDate, DateTime? CancelledAt, string? CancelReason, IReadOnlyList<SubscriptionItemDto> Items);

public record PaymentDto(Guid Id, Guid? SubscriptionId, Guid? OrderId, decimal Amount, string Currency, PaymentStatus Status, PaymentType PaymentType, string Provider, string? ProviderPaymentId, string? ProviderConversationId, string? ProviderToken, DateTime CreatedAt, DateTime? PaidAt, string? FailureReason);
public record CheckoutRequest(Guid SubscriptionId, string? CardToken, string? DiscountCode, bool SaveCard = false);
public record CheckoutResponse(PaymentDto Payment, string? CheckoutFormContent, string? PaymentPageUrl, string? ProviderToken);
public record CartCheckoutRequest(string? UserId, string PurchaseType, bool SaveCard, CartCheckoutAddressRequest Address, IReadOnlyList<CartCheckoutItemRequest> Items, CartCheckoutTotalsRequest Totals);
public record CartCheckoutAddressRequest(string Id, string Title, string FullName, string Phone, string City, string District, string FullAddress, bool IsDefault);
public record CartCheckoutItemRequest(string ProductId, string ProductName, int Quantity, decimal UnitPrice, string PurchaseType);
public record CartCheckoutTotalsRequest(decimal Subtotal, decimal DiscountTotal, decimal ShippingTotal, decimal TaxTotal, decimal GrandTotal);
public record CartCheckoutResponse(string? CheckoutFormContent, string? PaymentPageUrl, string? ProviderToken, string ConversationId);
public record PaymentProviderResult(bool Success, string? ProviderPaymentId, string? ProviderTransactionId, string? ProviderConversationId, string? ProviderToken, string? CheckoutFormContent, string? PaymentPageUrl, string? FailureReason, string? ProviderCardToken = null, string? ProviderCardUserKey = null, string? LastFourDigits = null, string? CardBrand = null, string? BinNumber = null);
public record PaymentInitializeRequest(Guid PaymentId, Guid UserId, Guid SubscriptionId, decimal Amount, string Currency, string ConversationId, string CallbackUrl, string? CardToken, bool SaveCard, string BuyerName, string BuyerEmail, AddressDto? Address, IReadOnlyList<OrderItemDto> Items);
public record PaymentCaptureRequest(Guid PaymentId, Guid UserId, Guid SubscriptionId, decimal Amount, string Currency, string ConversationId, string? CardToken, string? CardUserKey);
public record ProviderCallbackResult(bool Success, string? ProviderPaymentId, string? ProviderTransactionId, string? ProviderConversationId, string ProviderToken, string? FailureReason, string? ProviderCardToken = null, string? ProviderCardUserKey = null, string? LastFourDigits = null, string? CardBrand = null, string? BinNumber = null);
public record IyzicoCallbackRequest(string Token, string? ConversationId);
public record IyzicoWebhookRequest(string? Token, string? PaymentId, string? ConversationId, string? Status, string? Signature);
public record PaymentQuery(string? Status, string? Provider);
public record SavedCardDto(Guid Id, string Provider, string? CardAlias, string? BinNumber, string? LastFourDigits, string? CardBrand, bool IsDefault, DateTime CreatedAt);
public record CancelSubscriptionRequest(string? Reason);

public record OrderItemDto(string ProductName, decimal UnitPrice, int Quantity);
public record ShipmentDto(string? Carrier, string? TrackingNumber, string? TrackingUrl, DateTime? ShippedAt, DateTime? DeliveredAt);
public record OrderDto(Guid Id, string OrderNumber, OrderStatus Status, decimal Subtotal, decimal DiscountAmount, decimal Total, string? DiscountCodeText, DateTime CreatedAt, IReadOnlyList<OrderItemDto> Items, ShipmentDto? Shipment);
public record UpdateOrderStatusRequest(OrderStatus Status);
public record UpdateShipmentRequest(string Carrier, string TrackingNumber, string? TrackingUrl);

public record DiscountCodeDto(Guid Id, string Code, string? Description, DiscountType DiscountType, decimal Value, decimal? MinimumCartAmount, int? UsageLimit, int? UsageLimitPerUser, DateTime StartsAt, DateTime EndsAt, bool IsActive, DiscountApplicability Applicability);
public record DiscountCodeUpsertRequest(string Code, string? Description, DiscountType DiscountType, decimal Value, decimal? MinimumCartAmount, int? UsageLimit, int? UsageLimitPerUser, DateTime StartsAt, DateTime EndsAt, bool IsActive, DiscountApplicability Applicability);
public record ValidateDiscountCodeRequest(string Code, BillingPeriod BillingPeriod, decimal CartAmount);
public record DiscountValidationDto(bool IsValid, decimal DiscountAmount, string? Message);

public record AdminDashboardSummary(int TotalUsers, int ActiveSubscriptions, decimal MonthlyRevenue, decimal YearlyRevenue, int PendingOrders, int ShippedOrders, int FailedPayments);
