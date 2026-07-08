namespace SubscriptionCommerce.Domain.Enums;

public enum SubscriptionStatus { Pending, Active, PastDue, Paused, Suspended, Cancelled, Expired }
public enum BillingPeriod { Monthly, Yearly }
public enum OrderStatus { PendingPayment, Paid, Preparing, Shipped, Delivered, Cancelled, Refunded }
public enum PaymentStatus { Pending, Success, Failed, Refunded }
public enum PaymentType { OneTime, SubscriptionInitial, SubscriptionRenewal }
public enum DiscountType { Percentage, FixedAmount }
public enum DiscountApplicability { All, MonthlyOnly, YearlyOnly }
public enum StockStatus { InStock, OutOfStock }
