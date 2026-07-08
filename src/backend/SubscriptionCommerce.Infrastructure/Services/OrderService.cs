using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Domain.Enums;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class OrderService(ApplicationDbContext db) : IOrderService
{
    public async Task<IReadOnlyList<OrderDto>> GetMyOrdersAsync(Guid userId, CancellationToken ct) => await db.Orders.WithDetails().Where(x => x.UserId == userId).OrderByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToListAsync(ct);
    public async Task<OrderDto?> GetMyOrderAsync(Guid userId, Guid id, CancellationToken ct) => (await db.Orders.WithDetails().FirstOrDefaultAsync(x => x.UserId == userId && x.Id == id, ct))?.ToDto();
    public async Task<IReadOnlyList<OrderDto>> GetAdminOrdersAsync(CancellationToken ct) => await db.Orders.WithDetails().OrderByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToListAsync(ct);
    public async Task<OrderDto?> GetAdminOrderAsync(Guid id, CancellationToken ct) => (await db.Orders.WithDetails().FirstOrDefaultAsync(x => x.Id == id, ct))?.ToDto();

    public async Task<ApiResponse<OrderDto>> UpdateStatusAsync(Guid id, UpdateOrderStatusRequest request, CancellationToken ct)
    {
        var order = await db.Orders.WithDetails().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (order is null) return ApiResponse<OrderDto>.Fail("Order was not found.");
        if (request.Status is OrderStatus.Shipped or OrderStatus.Delivered && order.Payment?.Status != PaymentStatus.Success) return ApiResponse<OrderDto>.Fail("Order cannot ship before successful payment.");
        order.Status = request.Status; order.UpdatedAt = DateTime.UtcNow;
        if (request.Status == OrderStatus.Shipped && order.Shipment is not null) order.Shipment.ShippedAt ??= DateTime.UtcNow;
        if (request.Status == OrderStatus.Delivered && order.Shipment is not null) order.Shipment.DeliveredAt ??= DateTime.UtcNow;
        await db.SaveChangesAsync(ct); return ApiResponse<OrderDto>.Ok(order.ToDto());
    }

    public async Task<ApiResponse<OrderDto>> UpdateShipmentAsync(Guid id, UpdateShipmentRequest request, CancellationToken ct)
    {
        var order = await db.Orders.WithDetails().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (order is null) return ApiResponse<OrderDto>.Fail("Order was not found.");
        if (order.Payment?.Status != PaymentStatus.Success) return ApiResponse<OrderDto>.Fail("Shipment cannot be created before successful payment.");
        order.Shipment ??= new Shipment { OrderId = order.Id };
        order.Shipment.Carrier = request.Carrier; order.Shipment.TrackingNumber = request.TrackingNumber; order.Shipment.TrackingUrl = request.TrackingUrl; order.Shipment.ShippedAt ??= DateTime.UtcNow;
        order.Status = OrderStatus.Shipped; await db.SaveChangesAsync(ct); return ApiResponse<OrderDto>.Ok(order.ToDto());
    }
}
