using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Infrastructure.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>(options), IApplicationDbContext
{
    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<SubscriptionPlan> SubscriptionPlans => Set<SubscriptionPlan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<SubscriptionItem> SubscriptionItems => Set<SubscriptionItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<SavedCard> SavedCards => Set<SavedCard>();
    public DbSet<DiscountCode> DiscountCodes => Set<DiscountCode>();
    public DbSet<DiscountCodeUsage> DiscountCodeUsages => Set<DiscountCodeUsage>();
    public DbSet<EmailVerificationToken> EmailVerificationTokens => Set<EmailVerificationToken>();
    public DbSet<PendingRegistration> PendingRegistrations => Set<PendingRegistration>();
    public DbSet<PhoneVerificationCode> PhoneVerificationCodes => Set<PhoneVerificationCode>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<AppUser>().ToTable("Users");
        builder.Entity<IdentityRole<Guid>>().ToTable("Roles");
        builder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles");
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("UserLogins");
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("UserTokens");

        builder.Entity<Category>().HasIndex(x => x.Name).IsUnique();
        builder.Entity<Product>().Property(x => x.Price).HasPrecision(18, 2);
        builder.Entity<SubscriptionPlan>().Property(x => x.MonthlyPrice).HasPrecision(18, 2);
        builder.Entity<SubscriptionPlan>().Property(x => x.YearlyPrice).HasPrecision(18, 2);
        builder.Entity<SubscriptionPlan>().Property(x => x.YearlyDiscountPercentage).HasPrecision(5, 2);
        builder.Entity<SubscriptionPlan>().Property(x => x.MinimumCartAmount).HasPrecision(18, 2);
        builder.Entity<SubscriptionItem>().HasIndex(x => new { x.SubscriptionId, x.ProductId }).IsUnique();
        builder.Entity<SubscriptionItem>().Property(x => x.UnitPriceSnapshot).HasPrecision(18, 2);
        builder.Entity<SubscriptionItem>().Property(x => x.DiscountRateSnapshot).HasPrecision(5, 2);
        builder.Entity<SubscriptionItem>().Property(x => x.FinalUnitPriceSnapshot).HasPrecision(18, 2);
        builder.Entity<Subscription>().Property(x => x.NextPaymentAmount).HasPrecision(18, 2);
        builder.Entity<Subscription>().HasOne(x => x.SavedCard).WithMany().HasForeignKey(x => x.SavedCardId).OnDelete(DeleteBehavior.SetNull);
        builder.Entity<Order>().Property(x => x.Subtotal).HasPrecision(18, 2);
        builder.Entity<Order>().Property(x => x.DiscountAmount).HasPrecision(18, 2);
        builder.Entity<Order>().Property(x => x.Total).HasPrecision(18, 2);
        builder.Entity<Order>().HasIndex(x => x.OrderNumber).IsUnique();
        builder.Entity<Order>().HasOne(x => x.Payment).WithMany().HasForeignKey(x => x.PaymentId).OnDelete(DeleteBehavior.SetNull);
        builder.Entity<OrderItem>().Property(x => x.UnitPrice).HasPrecision(18, 2);
        builder.Entity<Payment>().Property(x => x.Amount).HasPrecision(18, 2);
        builder.Entity<Payment>().HasIndex(x => x.ProviderToken);
        builder.Entity<DiscountCode>().HasIndex(x => x.Code).IsUnique();
        builder.Entity<PendingRegistration>().HasIndex(x => x.NormalizedEmail).IsUnique();
        builder.Entity<DiscountCode>().Property(x => x.Value).HasPrecision(18, 2);
        builder.Entity<DiscountCode>().Property(x => x.MinimumCartAmount).HasPrecision(18, 2);
        builder.Entity<Order>().HasOne(x => x.Shipment).WithOne(x => x.Order).HasForeignKey<Shipment>(x => x.OrderId);
        builder.Entity<SavedCard>().HasIndex(x => new { x.UserId, x.Provider, x.ProviderCardToken }).IsUnique();

        Seed(builder);
    }

    private static void Seed(ModelBuilder builder)
    {
        var adminRoleId = Guid.Parse("10000000-0000-0000-0000-000000000001");
        var customerRoleId = Guid.Parse("10000000-0000-0000-0000-000000000002");
        builder.Entity<IdentityRole<Guid>>().HasData(
            new IdentityRole<Guid> { Id = adminRoleId, Name = "Admin", NormalizedName = "ADMIN" },
            new IdentityRole<Guid> { Id = customerRoleId, Name = "Customer", NormalizedName = "CUSTOMER" });

        var categories = new[]
        {
            new Category { Id = Guid.Parse("20000000-0000-0000-0000-000000000001"), Name = "Essentials", Description = "Everyday subscription-ready products" },
            new Category { Id = Guid.Parse("20000000-0000-0000-0000-000000000002"), Name = "Premium", Description = "Higher value curated products" }
        };
        builder.Entity<Category>().HasData(categories);

        builder.Entity<Product>().HasData(
            new Product { Id = Guid.Parse("30000000-0000-0000-0000-000000000001"), CategoryId = categories[0].Id, Name = "Starter Item", Description = "A flexible starter product for subscription boxes.", Price = 149, StockQuantity = 100, IsFeatured = true, ImageUrl = "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1" },
            new Product { Id = Guid.Parse("30000000-0000-0000-0000-000000000002"), CategoryId = categories[1].Id, Name = "Premium Item", Description = "A premium add-on product with broad catalog usage.", Price = 249, StockQuantity = 60, IsFeatured = true, ImageUrl = "https://images.unsplash.com/photo-1542838132-92c53300491e" });

        builder.Entity<SubscriptionPlan>().HasData(
            new SubscriptionPlan { Id = Guid.Parse("40000000-0000-0000-0000-000000000001"), Name = "Core", Description = "A simple recurring plan for curated product boxes.", MonthlyPrice = 499, YearlyPrice = 5389, YearlyDiscountPercentage = 10, MinimumProductCount = 2, MinimumCartAmount = 250 },
            new SubscriptionPlan { Id = Guid.Parse("40000000-0000-0000-0000-000000000002"), Name = "Plus", Description = "More capacity and value for larger recurring needs.", MonthlyPrice = 799, YearlyPrice = 8629, YearlyDiscountPercentage = 10, MinimumProductCount = 3, MinimumCartAmount = 400 });

        builder.Entity<DiscountCode>().HasData(new DiscountCode
        {
            Id = Guid.Parse("50000000-0000-0000-0000-000000000001"),
            Code = "WELCOME10",
            Description = "Seed welcome discount",
            DiscountType = DiscountType.Percentage,
            Value = 10,
            MinimumCartAmount = 250,
            UsageLimit = 1000,
            UsageLimitPerUser = 1,
            StartsAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            EndsAt = new DateTime(2028, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            Applicability = DiscountApplicability.All
        });
    }
}
