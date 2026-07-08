using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[JwtAuthorize(Roles = "Customer,Admin")]
[Route("api/orders")]
public class OrdersController(IOrderService orders) : AppControllerBase
{
    [HttpGet("my")] public Task<IReadOnlyList<OrderDto>> Mine(CancellationToken ct) => orders.GetMyOrdersAsync(UserId, ct);
    [HttpGet("my/{id:guid}")] public async Task<ActionResult<OrderDto>> MyOrder(Guid id, CancellationToken ct) => (await orders.GetMyOrderAsync(UserId, id, ct)) is { } item ? Ok(item) : NotFound();
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin/orders")]
public class AdminOrdersController(IOrderService orders) : AppControllerBase
{
    [HttpGet] public Task<IReadOnlyList<OrderDto>> Get(CancellationToken ct) => orders.GetAdminOrdersAsync(ct);
    [HttpGet("{id:guid}")] public async Task<ActionResult<OrderDto>> GetById(Guid id, CancellationToken ct) => (await orders.GetAdminOrderAsync(id, ct)) is { } item ? Ok(item) : NotFound();
    [HttpPut("{id:guid}/status")] public async Task<ActionResult<ApiResponse<OrderDto>>> Status(Guid id, UpdateOrderStatusRequest request, CancellationToken ct) => FromResponse(await orders.UpdateStatusAsync(id, request, ct));
    [HttpPut("{id:guid}/shipment")] public async Task<ActionResult<ApiResponse<OrderDto>>> Shipment(Guid id, UpdateShipmentRequest request, CancellationToken ct) => FromResponse(await orders.UpdateShipmentAsync(id, request, ct));
}
