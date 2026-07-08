using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[JwtAuthorize(Roles = "Customer,Admin")]
[Route("api/subscriptions")]
public class SubscriptionController(ISubscriptionService subscriptions) : AppControllerBase
{
    [HttpPost("start")] public async Task<ActionResult<ApiResponse<SubscriptionDto>>> Start(StartSubscriptionRequest request, CancellationToken ct) => FromResponse(await subscriptions.StartAsync(UserId, request, ct));
    [HttpGet("my")] public async Task<ActionResult<ApiResponse<SubscriptionDto?>>> Mine(CancellationToken ct) => FromResponse(await subscriptions.GetMineAsync(UserId, ct));
    [HttpGet("my/list")] public Task<IReadOnlyList<SubscriptionDto>> MyList(CancellationToken ct) => subscriptions.GetMySubscriptionsAsync(UserId, ct);
    [HttpGet("{id:guid}")] public async Task<ActionResult<ApiResponse<SubscriptionDto>>> Get(Guid id, CancellationToken ct) => FromResponse(await subscriptions.GetAsync(UserId, id, User.IsInRole("Admin"), ct));
    [HttpPut("my/items")] public async Task<ActionResult<ApiResponse<SubscriptionDto>>> UpdateItems(UpdateSubscriptionItemsRequest request, CancellationToken ct) => FromResponse(await subscriptions.UpdateItemsAsync(UserId, request, ct));
    [HttpPost("my/pause")] public async Task<ActionResult<ApiResponse<object>>> Pause(CancellationToken ct) => FromResponse(await subscriptions.PauseAsync(UserId, ct));
    [HttpPost("my/resume")] public async Task<ActionResult<ApiResponse<object>>> Resume(CancellationToken ct) => FromResponse(await subscriptions.ResumeAsync(UserId, ct));
    [HttpPost("my/cancel")] public async Task<ActionResult<ApiResponse<object>>> Cancel(CancellationToken ct) => FromResponse(await subscriptions.CancelAsync(UserId, ct));
    [HttpPost("{id:guid}/cancel")] public async Task<ActionResult<ApiResponse<object>>> CancelById(Guid id, CancelSubscriptionRequest request, CancellationToken ct) => FromResponse(await subscriptions.CancelAsync(UserId, id, User.IsInRole("Admin"), request, ct));
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin/subscriptions")]
public class AdminSubscriptionsController(ISubscriptionService subscriptions) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<SubscriptionDto>> Get([FromQuery] string? status, [FromQuery] Guid? userId, [FromQuery] DateTime? nextPaymentBefore, [FromQuery] Guid? productId, CancellationToken ct) =>
        subscriptions.GetAdminSubscriptionsAsync(status, userId, nextPaymentBefore, productId, ct);
}
