using SubscriptionCommerce.Domain.Common;
using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Domain.Entities;

public class RefreshToken : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public bool IsActive => RevokedAt is null && ExpiresAt > DateTime.UtcNow;
}

public class DiscountCode : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal Value { get; set; }
    public decimal? MinimumCartAmount { get; set; }
    public int? UsageLimit { get; set; }
    public int? UsageLimitPerUser { get; set; }
    public DateTime StartsAt { get; set; } = DateTime.UtcNow;
    public DateTime EndsAt { get; set; } = DateTime.UtcNow.AddMonths(1);
    public bool IsActive { get; set; } = true;
    public DiscountApplicability Applicability { get; set; } = DiscountApplicability.All;
    public ICollection<DiscountCodeUsage> Usages { get; set; } = new List<DiscountCodeUsage>();
}

public class DiscountCodeUsage : BaseEntity
{
    public Guid DiscountCodeId { get; set; }
    public DiscountCode? DiscountCode { get; set; }
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public Guid? PaymentId { get; set; }
}

public class EmailVerificationToken : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
}

public class PendingRegistration : BaseEntity
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string NormalizedEmail { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string PasswordHash { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public int Attempts { get; set; }
    public DateTime? VerifiedAt { get; set; }
}

public class PhoneVerificationCode : BaseEntity
{
    public Guid UserId { get; set; }
    public AppUser? User { get; set; }
    public string Code { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
}
