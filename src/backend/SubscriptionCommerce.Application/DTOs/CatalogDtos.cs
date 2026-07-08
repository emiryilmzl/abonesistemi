using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Application.DTOs;

public record CategoryDto(Guid Id, string Name, string? Description, bool IsActive);
public record CategoryUpsertRequest(string Name, string? Description, bool IsActive);

public record ProductDto(Guid Id, string Name, string Description, Guid CategoryId, string CategoryName, string? ImageUrl, decimal Price, StockStatus StockStatus, int StockQuantity, bool IsActive, decimal? Weight, decimal? VolumeWeight, bool IsAvailableForSubscription, bool IsFeatured);
public record ProductUpsertRequest(string Name, string Description, Guid CategoryId, string? ImageUrl, decimal Price, StockStatus StockStatus, int StockQuantity, bool IsActive, decimal? Weight, decimal? VolumeWeight, bool IsAvailableForSubscription, bool IsFeatured);

public record SubscriptionPlanDto(Guid Id, string Name, string Description, decimal MonthlyPrice, decimal YearlyPrice, decimal YearlyDiscountPercentage, int MinimumProductCount, decimal? MinimumCartAmount, bool IsActive);
public record SubscriptionPlanUpsertRequest(string Name, string Description, decimal MonthlyPrice, decimal YearlyPrice, decimal YearlyDiscountPercentage, int MinimumProductCount, decimal? MinimumCartAmount, bool IsActive);
