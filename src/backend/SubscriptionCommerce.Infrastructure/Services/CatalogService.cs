using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class CatalogService(ApplicationDbContext db) : ICatalogService
{
    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(bool includeInactive, CancellationToken ct) =>
        await db.Categories.Where(x => includeInactive || x.IsActive).OrderBy(x => x.Name).Select(x => x.ToDto()).ToListAsync(ct);

    public async Task<CategoryDto> CreateCategoryAsync(CategoryUpsertRequest request, CancellationToken ct)
    {
        var entity = new Category { Name = request.Name, Description = request.Description, IsActive = request.IsActive };
        db.Categories.Add(entity); await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<CategoryDto?> UpdateCategoryAsync(Guid id, CategoryUpsertRequest request, CancellationToken ct)
    {
        var entity = await db.Categories.FindAsync([id], ct); if (entity is null) return null;
        entity.Name = request.Name; entity.Description = request.Description; entity.IsActive = request.IsActive; entity.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<bool> DeleteCategoryAsync(Guid id, CancellationToken ct)
    {
        var entity = await db.Categories.FindAsync([id], ct); if (entity is null) return false;
        entity.IsActive = false; entity.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct); return true;
    }

    public async Task<IReadOnlyList<ProductDto>> GetProductsAsync(Guid? categoryId, bool includeInactive, CancellationToken ct) =>
        await db.Products.Include(x => x.Category)
            .Where(x => (includeInactive || x.IsActive) && (!categoryId.HasValue || x.CategoryId == categoryId))
            .OrderByDescending(x => x.IsFeatured).ThenBy(x => x.Name).Select(x => x.ToDto()).ToListAsync(ct);

    public async Task<ProductDto?> GetProductAsync(Guid id, CancellationToken ct) =>
        (await db.Products.Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id, ct))?.ToDto();

    public async Task<ProductDto> CreateProductAsync(ProductUpsertRequest request, CancellationToken ct)
    {
        var entity = new Product { Name = request.Name, Description = request.Description, CategoryId = request.CategoryId, ImageUrl = request.ImageUrl, Price = request.Price, StockStatus = request.StockStatus, StockQuantity = request.StockQuantity, IsActive = request.IsActive, Weight = request.Weight, VolumeWeight = request.VolumeWeight, IsAvailableForSubscription = request.IsAvailableForSubscription, IsFeatured = request.IsFeatured };
        db.Products.Add(entity); await db.SaveChangesAsync(ct);
        await db.Entry(entity).Reference(x => x.Category).LoadAsync(ct); return entity.ToDto();
    }

    public async Task<ProductDto?> UpdateProductAsync(Guid id, ProductUpsertRequest request, CancellationToken ct)
    {
        var entity = await db.Products.Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id, ct); if (entity is null) return null;
        entity.Name = request.Name; entity.Description = request.Description; entity.CategoryId = request.CategoryId; entity.ImageUrl = request.ImageUrl; entity.Price = request.Price; entity.StockStatus = request.StockStatus; entity.StockQuantity = request.StockQuantity; entity.IsActive = request.IsActive; entity.Weight = request.Weight; entity.VolumeWeight = request.VolumeWeight; entity.IsAvailableForSubscription = request.IsAvailableForSubscription; entity.IsFeatured = request.IsFeatured; entity.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct); await db.Entry(entity).Reference(x => x.Category).LoadAsync(ct); return entity.ToDto();
    }

    public async Task<bool> DeleteProductAsync(Guid id, CancellationToken ct)
    {
        var entity = await db.Products.FindAsync([id], ct); if (entity is null) return false;
        entity.IsActive = false; entity.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct); return true;
    }

    public async Task<IReadOnlyList<SubscriptionPlanDto>> GetPlansAsync(bool includeInactive, CancellationToken ct) =>
        await db.SubscriptionPlans.Where(x => includeInactive || x.IsActive).OrderBy(x => x.MonthlyPrice).Select(x => x.ToDto()).ToListAsync(ct);

    public async Task<SubscriptionPlanDto> CreatePlanAsync(SubscriptionPlanUpsertRequest request, CancellationToken ct)
    {
        var entity = new SubscriptionPlan { Name = request.Name, Description = request.Description, MonthlyPrice = request.MonthlyPrice, YearlyPrice = request.YearlyPrice, YearlyDiscountPercentage = request.YearlyDiscountPercentage, MinimumProductCount = request.MinimumProductCount, MinimumCartAmount = request.MinimumCartAmount, IsActive = request.IsActive };
        db.SubscriptionPlans.Add(entity); await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<SubscriptionPlanDto?> UpdatePlanAsync(Guid id, SubscriptionPlanUpsertRequest request, CancellationToken ct)
    {
        var entity = await db.SubscriptionPlans.FindAsync([id], ct); if (entity is null) return null;
        entity.Name = request.Name; entity.Description = request.Description; entity.MonthlyPrice = request.MonthlyPrice; entity.YearlyPrice = request.YearlyPrice; entity.YearlyDiscountPercentage = request.YearlyDiscountPercentage; entity.MinimumProductCount = request.MinimumProductCount; entity.MinimumCartAmount = request.MinimumCartAmount; entity.IsActive = request.IsActive; entity.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct); return entity.ToDto();
    }

    public async Task<bool> DeletePlanAsync(Guid id, CancellationToken ct)
    {
        var entity = await db.SubscriptionPlans.FindAsync([id], ct); if (entity is null) return false;
        entity.IsActive = false; entity.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(ct); return true;
    }
}
