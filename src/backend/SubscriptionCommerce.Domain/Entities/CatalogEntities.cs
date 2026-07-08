using SubscriptionCommerce.Domain.Common;
using SubscriptionCommerce.Domain.Enums;

namespace SubscriptionCommerce.Domain.Entities;

public class Category : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<Product> Products { get; set; } = new List<Product>();
}

public class Product : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public Category? Category { get; set; }
    public string? ImageUrl { get; set; }
    public decimal Price { get; set; }
    public StockStatus StockStatus { get; set; } = StockStatus.InStock;
    public int StockQuantity { get; set; }
    public bool IsActive { get; set; } = true;
    public decimal? Weight { get; set; }
    public decimal? VolumeWeight { get; set; }
    public bool IsAvailableForSubscription { get; set; } = true;
    public bool IsFeatured { get; set; }
}

public class SubscriptionPlan : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal MonthlyPrice { get; set; }
    public decimal YearlyPrice { get; set; }
    public decimal YearlyDiscountPercentage { get; set; }
    public int MinimumProductCount { get; set; } = 1;
    public decimal? MinimumCartAmount { get; set; }
    public bool IsActive { get; set; } = true;
}
