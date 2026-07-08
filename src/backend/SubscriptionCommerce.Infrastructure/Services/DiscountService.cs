using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Domain.Enums;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class DiscountService(ApplicationDbContext db) : IDiscountService
{
    public async Task<DiscountValidationDto> ValidateAsync(Guid? userId, ValidateDiscountCodeRequest request, CancellationToken ct)
    {
        var code = await db.DiscountCodes.Include(x => x.Usages).FirstOrDefaultAsync(x => x.Code == request.Code.ToUpper(), ct);
        if (code is null || !code.IsActive) return new(false, 0, "Discount code is not active.");
        if (DateTime.UtcNow < code.StartsAt || DateTime.UtcNow > code.EndsAt) return new(false, 0, "Discount code is outside its date range.");
        if (code.MinimumCartAmount.HasValue && request.CartAmount < code.MinimumCartAmount) return new(false, 0, "Cart amount is below minimum.");
        if (code.Applicability == DiscountApplicability.MonthlyOnly && request.BillingPeriod != BillingPeriod.Monthly) return new(false, 0, "Code is only valid for monthly subscriptions.");
        if (code.Applicability == DiscountApplicability.YearlyOnly && request.BillingPeriod != BillingPeriod.Yearly) return new(false, 0, "Code is only valid for yearly subscriptions.");
        if (code.UsageLimit.HasValue && code.Usages.Count >= code.UsageLimit) return new(false, 0, "Usage limit reached.");
        if (userId.HasValue && code.UsageLimitPerUser.HasValue && code.Usages.Count(x => x.UserId == userId) >= code.UsageLimitPerUser) return new(false, 0, "User usage limit reached.");
        var amount = code.DiscountType == DiscountType.Percentage ? request.CartAmount * code.Value / 100 : code.Value;
        return new(true, Math.Min(amount, request.CartAmount), null);
    }

    public async Task<IReadOnlyList<DiscountCodeDto>> GetAsync(CancellationToken ct) => await db.DiscountCodes.OrderBy(x => x.Code).Select(x => x.ToDto()).ToListAsync(ct);

    public async Task<DiscountCodeDto> CreateAsync(DiscountCodeUpsertRequest request, CancellationToken ct)
    {
        var entity = new DiscountCode { Code = request.Code.ToUpper(), Description = request.Description, DiscountType = request.DiscountType, Value = request.Value, MinimumCartAmount = request.MinimumCartAmount, UsageLimit = request.UsageLimit, UsageLimitPerUser = request.UsageLimitPerUser, StartsAt = request.StartsAt, EndsAt = request.EndsAt, IsActive = request.IsActive, Applicability = request.Applicability };
        db.DiscountCodes.Add(entity); await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<DiscountCodeDto?> UpdateAsync(Guid id, DiscountCodeUpsertRequest request, CancellationToken ct)
    {
        var entity = await db.DiscountCodes.FindAsync([id], ct); if (entity is null) return null;
        entity.Code = request.Code.ToUpper(); entity.Description = request.Description; entity.DiscountType = request.DiscountType; entity.Value = request.Value; entity.MinimumCartAmount = request.MinimumCartAmount; entity.UsageLimit = request.UsageLimit; entity.UsageLimitPerUser = request.UsageLimitPerUser; entity.StartsAt = request.StartsAt; entity.EndsAt = request.EndsAt; entity.IsActive = request.IsActive; entity.Applicability = request.Applicability; entity.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken ct)
    {
        var entity = await db.DiscountCodes.FindAsync([id], ct); if (entity is null) return false;
        entity.IsActive = false; entity.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct); return true;
    }
}
