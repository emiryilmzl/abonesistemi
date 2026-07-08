using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Infrastructure.Services;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[Route("api/discount-codes")]
public class DiscountValidationController(IDiscountService discounts) : AppControllerBase
{
    [HttpPost("validate")] public Task<DiscountValidationDto> Validate(ValidateDiscountCodeRequest request, CancellationToken ct) => discounts.ValidateAsync(User.Identity?.IsAuthenticated == true ? UserId : null, request, ct);
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin/discount-codes")]
public class AdminDiscountCodesController(IDiscountService discounts) : ControllerBase
{
    [HttpGet] public Task<IReadOnlyList<DiscountCodeDto>> Get(CancellationToken ct) => discounts.GetAsync(ct);
    [HttpPost] public Task<DiscountCodeDto> Create(DiscountCodeUpsertRequest request, CancellationToken ct) => discounts.CreateAsync(request, ct);
    [HttpPut("{id:guid}")] public async Task<ActionResult<DiscountCodeDto>> Update(Guid id, DiscountCodeUpsertRequest request, CancellationToken ct) => (await discounts.UpdateAsync(id, request, ct)) is { } item ? Ok(item) : NotFound();
    [HttpDelete("{id:guid}")] public async Task<IActionResult> Delete(Guid id, CancellationToken ct) => await discounts.DeleteAsync(id, ct) ? NoContent() : NotFound();
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin/dashboard")]
public class AdminDashboardController(AdminDashboardService dashboard) : ControllerBase
{
    [HttpGet("summary")] public Task<AdminDashboardSummary> Summary(CancellationToken ct) => dashboard.GetSummaryAsync(ct);
}
