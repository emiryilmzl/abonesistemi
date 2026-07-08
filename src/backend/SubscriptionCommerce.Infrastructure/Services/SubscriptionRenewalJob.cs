using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Enums;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class SubscriptionRenewalJob(ApplicationDbContext db, IPaymentService paymentService, ILogger<SubscriptionRenewalJob> logger) : ISubscriptionRenewalJob
{
    public async Task ProcessDueRenewalsAsync(CancellationToken ct = default)
    {
        var due = await db.Subscriptions
            .Where(x => x.Status == SubscriptionStatus.Active && x.RenewalDate <= DateTime.UtcNow)
            .Select(x => new { x.Id, x.UserId })
            .ToListAsync(ct);

        foreach (var item in due)
        {
            try
            {
                await paymentService.RenewAsync(item.Id, ct);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Renewal failed for subscription {SubscriptionId}", item.Id);
            }
        }
    }
}

public class AdminDashboardService(ApplicationDbContext db)
{
    public async Task<SubscriptionCommerce.Application.DTOs.AdminDashboardSummary> GetSummaryAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var yearStart = new DateTime(now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        return new(
            await db.Users.CountAsync(ct),
            await db.Subscriptions.CountAsync(x => x.Status == SubscriptionStatus.Active, ct),
            await db.Payments.Where(x => x.Status == PaymentStatus.Success && x.CreatedAt >= monthStart).SumAsync(x => x.Amount, ct),
            await db.Payments.Where(x => x.Status == PaymentStatus.Success && x.CreatedAt >= yearStart).SumAsync(x => x.Amount, ct),
            await db.Orders.CountAsync(x => x.Status == OrderStatus.Paid || x.Status == OrderStatus.Preparing, ct),
            await db.Orders.CountAsync(x => x.Status == OrderStatus.Shipped, ct),
            await db.Payments.CountAsync(x => x.Status == PaymentStatus.Failed, ct));
    }
}
