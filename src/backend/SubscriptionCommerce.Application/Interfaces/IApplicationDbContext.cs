using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Domain.Entities;

namespace SubscriptionCommerce.Application.Interfaces;

public interface IApplicationDbContext
{
    DbSet<Address> Addresses { get; }
    DbSet<Category> Categories { get; }
    DbSet<Product> Products { get; }
    DbSet<SubscriptionPlan> SubscriptionPlans { get; }
    DbSet<Subscription> Subscriptions { get; }
    DbSet<SubscriptionItem> SubscriptionItems { get; }
    DbSet<Order> Orders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<Payment> Payments { get; }
    DbSet<SavedCard> SavedCards { get; }
    DbSet<DiscountCode> DiscountCodes { get; }
    DbSet<DiscountCodeUsage> DiscountCodeUsages { get; }
    DbSet<EmailVerificationToken> EmailVerificationTokens { get; }
    DbSet<PendingRegistration> PendingRegistrations { get; }
    DbSet<PhoneVerificationCode> PhoneVerificationCodes { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
