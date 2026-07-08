using SubscriptionCommerce.Domain.Common;
using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Domain.Entities;

public class Address : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ContactName { get; set; } = string.Empty;
    public string Line1 { get; set; } = string.Empty;
    public string? Line2 { get; set; }
    public string District { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Country { get; set; } = "Turkey";
    public string PostalCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
}

public class Subscription : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public Guid SubscriptionPlanId { get; set; }
    public SubscriptionPlan? Plan { get; set; }
    public Guid AddressId { get; set; }
    public Address? Address { get; set; }
    public BillingPeriod BillingPeriod { get; set; }
    public SubscriptionStatus Status { get; set; } = SubscriptionStatus.Pending;
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime RenewalDate { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? LastPaymentDate { get; set; }
    public decimal? NextPaymentAmount { get; set; }
    public int RenewalDay { get; set; }
    public int FailedPaymentAttempts { get; set; }
    public int RetryCount { get; set; }
    public string PaymentProvider { get; set; } = "Mock";
    public string? ProviderSubscriptionReference { get; set; }
    public string? ProviderCustomerId { get; set; }
    public string? ProviderCardToken { get; set; }
    public string? ProviderCardUserKey { get; set; }
    public Guid? SavedCardId { get; set; }
    public SavedCard? SavedCard { get; set; }
    public string? LastPaymentFailureReason { get; set; }
    public Guid? DiscountCodeId { get; set; }
    public DiscountCode? DiscountCode { get; set; }
    public ICollection<SubscriptionItem> Items { get; set; } = new List<SubscriptionItem>();
}

public class SubscriptionItem : BaseEntity
{
    public Guid SubscriptionId { get; set; }
    public Subscription? Subscription { get; set; }
    public Guid ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; } = 1;
    public string? ProductNameSnapshot { get; set; }
    public decimal? UnitPriceSnapshot { get; set; }
    public decimal? DiscountRateSnapshot { get; set; }
    public decimal? FinalUnitPriceSnapshot { get; set; }
}

public class Order : BaseEntity
{
    public string OrderNumber { get; set; } = string.Empty;
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public Guid? SubscriptionId { get; set; }
    public Subscription? Subscription { get; set; }
    public Guid? PaymentId { get; set; }
    public Payment? Payment { get; set; }
    public Guid AddressId { get; set; }
    public Address? Address { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;
    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal Total { get; set; }
    public string? DiscountCodeText { get; set; }
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public Shipment? Shipment { get; set; }
}

public class OrderItem : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order? Order { get; set; }
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal Total => UnitPrice * Quantity;
}

public class Payment : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public Guid? SubscriptionId { get; set; }
    public Subscription? Subscription { get; set; }
    public Guid? OrderId { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "TRY";
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public PaymentType PaymentType { get; set; } = PaymentType.SubscriptionInitial;
    public string Provider { get; set; } = "Mock";
    public string? ProviderPaymentId { get; set; }
    public string? ProviderTransactionId { get; set; }
    public string? ProviderConversationId { get; set; }
    public string? ProviderToken { get; set; }
    public string? FailureReason { get; set; }
    public DateTime? PaidAt { get; set; }
    public Guid? DiscountCodeId { get; set; }
    public DiscountCode? DiscountCode { get; set; }
}

public class SavedCard : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public string Provider { get; set; } = "Iyzico";
    public string ProviderCardToken { get; set; } = string.Empty;
    public string ProviderCardUserKey { get; set; } = string.Empty;
    public string? CardAlias { get; set; }
    public string? BinNumber { get; set; }
    public string? LastFourDigits { get; set; }
    public string? CardBrand { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;
}

public class Shipment : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order? Order { get; set; }
    public string? Carrier { get; set; }
    public string? TrackingNumber { get; set; }
    public string? TrackingUrl { get; set; }
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
}
