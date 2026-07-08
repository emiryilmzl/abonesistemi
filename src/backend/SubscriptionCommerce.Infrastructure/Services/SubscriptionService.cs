using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Domain.Enums;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class SubscriptionService(ApplicationDbContext db, IPaymentService paymentService, IConfiguration configuration) : ISubscriptionService
{
    public async Task<ApiResponse<SubscriptionDto>> StartAsync(Guid userId, StartSubscriptionRequest request, CancellationToken ct)
    {
        if (!configuration.GetValue("Subscription:AllowMultipleActiveSubscriptions", false) &&
            await db.Subscriptions.AnyAsync(x => x.UserId == userId && (x.Status == SubscriptionStatus.Active || x.Status == SubscriptionStatus.Pending || x.Status == SubscriptionStatus.PastDue || x.Status == SubscriptionStatus.Paused), ct))
            return ApiResponse<SubscriptionDto>.Fail("User already has an active or pending subscription.");

        var user = await db.Users.FindAsync([userId], ct);
        if (configuration.GetValue("Auth:RequireVerifiedContactForPayment", false) && user is { EmailConfirmed: false, IsPhoneVerified: false })
            return ApiResponse<SubscriptionDto>.Fail("Email or phone verification is required before payment.");

        var plan = await db.SubscriptionPlans.FirstOrDefaultAsync(x => x.Id == request.PlanId && x.IsActive, ct);
        if (plan is null) return ApiResponse<SubscriptionDto>.Fail("Subscription plan was not found.");
        if (!await db.Addresses.AnyAsync(x => x.Id == request.AddressId && x.UserId == userId, ct)) return ApiResponse<SubscriptionDto>.Fail("Address was not found.");
        if (request.Items.Sum(x => x.Quantity) < plan.MinimumProductCount) return ApiResponse<SubscriptionDto>.Fail($"At least {plan.MinimumProductCount} products are required.");

        var productIds = request.Items.Select(x => x.ProductId).ToHashSet();
        var products = await db.Products.Where(x => productIds.Contains(x.Id)).ToListAsync(ct);
        if (products.Count != productIds.Count || products.Any(x => !x.IsActive || !x.IsAvailableForSubscription || x.StockStatus != StockStatus.InStock || x.StockQuantity <= 0))
            return ApiResponse<SubscriptionDto>.Fail("Only active, in-stock subscription products can be added.");

        var subtotal = request.Items.Sum(i => products.Single(p => p.Id == i.ProductId).Price * i.Quantity);
        if (plan.MinimumCartAmount.HasValue && subtotal < plan.MinimumCartAmount) return ApiResponse<SubscriptionDto>.Fail("Subscription content is below minimum cart amount.");

        var now = DateTime.UtcNow;
        var subscription = new Subscription { UserId = userId, SubscriptionPlanId = plan.Id, AddressId = request.AddressId, BillingPeriod = request.BillingPeriod, Status = SubscriptionStatus.Pending, RenewalDate = now, RenewalDay = now.Day };
        db.Subscriptions.Add(subscription);
        foreach (var item in request.Items)
        {
            var product = products.Single(p => p.Id == item.ProductId);
            db.SubscriptionItems.Add(new SubscriptionItem
            {
                Subscription = subscription,
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                ProductNameSnapshot = product.Name,
                UnitPriceSnapshot = product.Price,
                DiscountRateSnapshot = 0,
                FinalUnitPriceSnapshot = product.Price
            });
        }
        await db.SaveChangesAsync(ct);

        var checkout = await paymentService.CheckoutAsync(userId, new CheckoutRequest(subscription.Id, request.CardToken, request.DiscountCode, request.SaveCard), ct);
        if (!checkout.Success) return ApiResponse<SubscriptionDto>.Fail(checkout.Message ?? "Payment failed.");
        return ApiResponse<SubscriptionDto>.Ok((await LoadSubscription(subscription.Id, ct))!.ToDto(), "Subscription started.");
    }

    public async Task<ApiResponse<SubscriptionDto?>> GetMineAsync(Guid userId, CancellationToken ct) => ApiResponse<SubscriptionDto?>.Ok((await ActiveQuery(userId).FirstOrDefaultAsync(ct))?.ToDto());

    public async Task<IReadOnlyList<SubscriptionDto>> GetMySubscriptionsAsync(Guid userId, CancellationToken ct) =>
        await db.Subscriptions
            .Include(x => x.Plan)
            .Include(x => x.Items).ThenInclude(x => x.Product)
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto())
            .ToListAsync(ct);

    public async Task<ApiResponse<SubscriptionDto>> GetAsync(Guid userId, Guid id, bool isAdmin, CancellationToken ct)
    {
        var subscription = await db.Subscriptions
            .Include(x => x.Plan)
            .Include(x => x.Items).ThenInclude(x => x.Product)
            .FirstOrDefaultAsync(x => x.Id == id && (isAdmin || x.UserId == userId), ct);
        return subscription is null
            ? ApiResponse<SubscriptionDto>.Fail("Subscription was not found.")
            : ApiResponse<SubscriptionDto>.Ok(subscription.ToDto());
    }

    public async Task<ApiResponse<SubscriptionDto>> UpdateItemsAsync(Guid userId, UpdateSubscriptionItemsRequest request, CancellationToken ct)
    {
        var subscription = await ActiveQuery(userId).FirstOrDefaultAsync(ct);
        if (subscription is null) return ApiResponse<SubscriptionDto>.Fail("Subscription was not found.");
        if (subscription.Status is SubscriptionStatus.Cancelled or SubscriptionStatus.Expired or SubscriptionStatus.Suspended) return ApiResponse<SubscriptionDto>.Fail("Subscription cannot be edited in its current state.");
        var productIds = request.Items.Select(x => x.ProductId).ToHashSet();
        var products = await db.Products.Where(x => productIds.Contains(x.Id)).ToListAsync(ct);
        if (products.Count != productIds.Count || products.Any(x => !x.IsActive || !x.IsAvailableForSubscription || x.StockStatus != StockStatus.InStock)) return ApiResponse<SubscriptionDto>.Fail("Invalid product selection.");
        db.SubscriptionItems.RemoveRange(subscription.Items);
        foreach (var item in request.Items) subscription.Items.Add(new SubscriptionItem { ProductId = item.ProductId, Quantity = item.Quantity });
        subscription.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct);
        return ApiResponse<SubscriptionDto>.Ok((await LoadSubscription(subscription.Id, ct))!.ToDto());
    }

    public async Task<ApiResponse<object>> PauseAsync(Guid userId, CancellationToken ct) => await SetStatus(userId, SubscriptionStatus.Paused, ct);
    public async Task<ApiResponse<object>> ResumeAsync(Guid userId, CancellationToken ct) => await SetStatus(userId, SubscriptionStatus.Active, ct);
    public async Task<ApiResponse<object>> CancelAsync(Guid userId, CancellationToken ct) => await SetStatus(userId, SubscriptionStatus.Cancelled, ct);

    public async Task<ApiResponse<object>> CancelAsync(Guid userId, Guid id, bool isAdmin, CancelSubscriptionRequest request, CancellationToken ct)
    {
        var subscription = await db.Subscriptions.FirstOrDefaultAsync(x => x.Id == id && (isAdmin || x.UserId == userId), ct);
        if (subscription is null) return ApiResponse<object>.Fail("Subscription was not found.");
        if (subscription.Status == SubscriptionStatus.Cancelled)
            return ApiResponse<object>.Ok(new { status = subscription.Status.ToString() }, "Subscription is already cancelled.");

        subscription.Status = SubscriptionStatus.Cancelled;
        subscription.CancelledAt = DateTime.UtcNow;
        subscription.CancelReason = string.IsNullOrWhiteSpace(request.Reason) ? "Kullanıcı isteği" : request.Reason.Trim();
        subscription.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return ApiResponse<object>.Ok(new { status = subscription.Status.ToString() }, "Subscription cancelled. Already paid orders are not affected.");
    }

    public async Task<IReadOnlyList<SubscriptionDto>> GetAdminSubscriptionsAsync(string? status, Guid? userId, DateTime? nextPaymentBefore, Guid? productId, CancellationToken ct)
    {
        var query = db.Subscriptions
            .Include(x => x.Plan)
            .Include(x => x.Items).ThenInclude(x => x.Product)
            .AsQueryable();

        if (Enum.TryParse<SubscriptionStatus>(status, true, out var parsedStatus))
            query = query.Where(x => x.Status == parsedStatus);
        if (userId.HasValue)
            query = query.Where(x => x.UserId == userId.Value);
        if (nextPaymentBefore.HasValue)
            query = query.Where(x => x.RenewalDate <= nextPaymentBefore.Value);
        if (productId.HasValue)
            query = query.Where(x => x.Items.Any(i => i.ProductId == productId.Value));

        return await query.OrderBy(x => x.RenewalDate).Select(x => x.ToDto()).ToListAsync(ct);
    }

    private async Task<ApiResponse<object>> SetStatus(Guid userId, SubscriptionStatus status, CancellationToken ct)
    {
        var subscription = await db.Subscriptions.FirstOrDefaultAsync(x => x.UserId == userId && x.Status != SubscriptionStatus.Cancelled && x.Status != SubscriptionStatus.Expired, ct);
        if (subscription is null) return ApiResponse<object>.Fail("Subscription was not found.");
        subscription.Status = status;
        if (status == SubscriptionStatus.Cancelled)
        {
            subscription.CancelledAt = DateTime.UtcNow;
            subscription.CancelReason = "Kullanıcı isteği";
        }
        subscription.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct);
        return ApiResponse<object>.Ok(new { status = subscription.Status.ToString() });
    }

    private IQueryable<Subscription> ActiveQuery(Guid userId) => db.Subscriptions.Include(x => x.Plan).Include(x => x.Items).ThenInclude(x => x.Product).Where(x => x.UserId == userId && x.Status != SubscriptionStatus.Cancelled && x.Status != SubscriptionStatus.Expired);
    private Task<Subscription?> LoadSubscription(Guid id, CancellationToken ct) => db.Subscriptions.Include(x => x.Plan).Include(x => x.Items).ThenInclude(x => x.Product).FirstOrDefaultAsync(x => x.Id == id, ct);
}
