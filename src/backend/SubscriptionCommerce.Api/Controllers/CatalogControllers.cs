using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController(ICatalogService catalog) : ControllerBase
{
    [HttpGet] public Task<IReadOnlyList<CategoryDto>> Get(CancellationToken ct) => catalog.GetCategoriesAsync(false, ct);
}

[ApiController]
[Route("api/products")]
public class ProductsController(ICatalogService catalog) : ControllerBase
{
    [HttpGet] public Task<IReadOnlyList<ProductDto>> Get([FromQuery] Guid? categoryId, CancellationToken ct) => catalog.GetProductsAsync(categoryId, false, ct);
    [HttpGet("{id:guid}")] public async Task<ActionResult<ProductDto>> GetById(Guid id, CancellationToken ct) => (await catalog.GetProductAsync(id, ct)) is { } product ? Ok(product) : NotFound();
}

[ApiController]
[Route("api/subscription-plans")]
public class SubscriptionPlansController(ICatalogService catalog) : ControllerBase
{
    [HttpGet] public Task<IReadOnlyList<SubscriptionPlanDto>> Get(CancellationToken ct) => catalog.GetPlansAsync(false, ct);
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin")]
public class AdminCatalogController(ICatalogService catalog) : ControllerBase
{
    [HttpGet("categories")] public Task<IReadOnlyList<CategoryDto>> GetCategories(CancellationToken ct) => catalog.GetCategoriesAsync(true, ct);
    [HttpPost("categories")] public Task<CategoryDto> CreateCategory(CategoryUpsertRequest request, CancellationToken ct) => catalog.CreateCategoryAsync(request, ct);
    [HttpPut("categories/{id:guid}")] public async Task<ActionResult<CategoryDto>> UpdateCategory(Guid id, CategoryUpsertRequest request, CancellationToken ct) => (await catalog.UpdateCategoryAsync(id, request, ct)) is { } item ? Ok(item) : NotFound();
    [HttpDelete("categories/{id:guid}")] public async Task<IActionResult> DeleteCategory(Guid id, CancellationToken ct) => await catalog.DeleteCategoryAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet("products")] public Task<IReadOnlyList<ProductDto>> GetProducts(CancellationToken ct) => catalog.GetProductsAsync(null, true, ct);
    [HttpPost("products")] public Task<ProductDto> CreateProduct(ProductUpsertRequest request, CancellationToken ct) => catalog.CreateProductAsync(request, ct);
    [HttpPut("products/{id:guid}")] public async Task<ActionResult<ProductDto>> UpdateProduct(Guid id, ProductUpsertRequest request, CancellationToken ct) => (await catalog.UpdateProductAsync(id, request, ct)) is { } item ? Ok(item) : NotFound();
    [HttpDelete("products/{id:guid}")] public async Task<IActionResult> DeleteProduct(Guid id, CancellationToken ct) => await catalog.DeleteProductAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet("subscription-plans")] public Task<IReadOnlyList<SubscriptionPlanDto>> GetPlans(CancellationToken ct) => catalog.GetPlansAsync(true, ct);
    [HttpPost("subscription-plans")] public Task<SubscriptionPlanDto> CreatePlan(SubscriptionPlanUpsertRequest request, CancellationToken ct) => catalog.CreatePlanAsync(request, ct);
    [HttpPut("subscription-plans/{id:guid}")] public async Task<ActionResult<SubscriptionPlanDto>> UpdatePlan(Guid id, SubscriptionPlanUpsertRequest request, CancellationToken ct) => (await catalog.UpdatePlanAsync(id, request, ct)) is { } item ? Ok(item) : NotFound();
    [HttpDelete("subscription-plans/{id:guid}")] public async Task<IActionResult> DeletePlan(Guid id, CancellationToken ct) => await catalog.DeletePlanAsync(id, ct) ? NoContent() : NotFound();
}
