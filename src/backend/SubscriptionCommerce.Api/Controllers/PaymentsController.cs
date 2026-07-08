using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Security.Cryptography;
using System.Text;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Application.Settings;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[JwtAuthorize(Roles = "Customer,Admin")]
[Route("api/payments")]
public class PaymentsController(IPaymentService payments, IOptions<PaymentSettings> paymentOptions, ILogger<PaymentsController> logger, ApplicationDbContext db) : AppControllerBase
{
    private readonly PaymentSettings paymentSettings = paymentOptions.Value;

    [HttpPost("checkout")] public async Task<ActionResult<ApiResponse<CheckoutResponse>>> Checkout(CheckoutRequest request, CancellationToken ct) => FromResponse(await payments.CheckoutAsync(UserId, request, ct));
    [AllowAnonymous, HttpPost("iyzico/checkout/cart")]
    public async Task<ActionResult<ApiResponse<CartCheckoutResponse>>> IyzicoCartCheckout(CartCheckoutRequest request, CancellationToken ct)
    {
        var userId = User.Identity?.IsAuthenticated == true
            ? UserId
            : StableGuestUserId(request.UserId);
        return FromResponse(await payments.InitializeCartCheckoutAsync(userId, request, ct));
    }
    [HttpPost("webhook"), AllowAnonymous] public IActionResult Webhook() => Ok(new { received = true });

    [AcceptVerbs("GET", "POST")]
    [Route("iyzico/callback")]
    [AllowAnonymous]
    public async Task<IActionResult> IyzicoCallback(CancellationToken ct)
    {
        var request = await ReadIyzicoCallbackRequestAsync(ct);
        logger.LogInformation("iyzico callback request received. Method={Method} QueryKeys={QueryKeys} Token={Token} ConversationId={ConversationId}",
            Request.Method, string.Join(",", Request.Query.Keys), request?.Token, request?.ConversationId);

        if (request is null || string.IsNullOrWhiteSpace(request.Token))
        {
            logger.LogWarning("iyzico callback rejected because token is missing. Method={Method}", Request.Method);
            return Redirect(BuildFrontendPaymentResultUrl(false, null, null, null, "token-missing"));
        }

        var result = await payments.CompleteProviderPaymentAsync("Iyzico", request.Token, request.ConversationId, ct);
        logger.LogInformation("iyzico callback processed. Success={Success} PaymentId={PaymentId} OrderId={OrderId} Message={Message}",
            result.Success, result.Data?.Id, result.Data?.OrderId, result.Message);

        var orderNumber = result.Data?.OrderId is { } orderId
            ? await db.Orders.Where(x => x.Id == orderId).Select(x => x.OrderNumber).FirstOrDefaultAsync(ct)
            : null;

        return Redirect(BuildFrontendPaymentResultUrl(result.Success, result.Data?.Id, result.Data?.OrderId, orderNumber, result.Message));
    }

    [HttpPost("iyzico/webhook"), AllowAnonymous]
    public async Task<ActionResult<ApiResponse<PaymentDto>>> IyzicoWebhook(IyzicoWebhookRequest request, CancellationToken ct) => FromResponse(await payments.HandleWebhookAsync("Iyzico", request, ct));

    [HttpGet("my-history")] public Task<IReadOnlyList<PaymentDto>> Mine(CancellationToken ct) => payments.GetMyHistoryAsync(UserId, ct);
    [HttpGet("cards")] public Task<IReadOnlyList<SavedCardDto>> Cards(CancellationToken ct) => payments.GetSavedCardsAsync(UserId, ct);

    private static Guid StableGuestUserId(string? userId)
    {
        var raw = string.IsNullOrWhiteSpace(userId) ? "guest-checkout" : userId.Trim();
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw));
        return new Guid(bytes[..16]);
    }

    private async Task<IyzicoCallbackRequest?> ReadIyzicoCallbackRequestAsync(CancellationToken ct)
    {
        if (HttpMethods.IsGet(Request.Method))
            return new IyzicoCallbackRequest(Request.Query["token"].ToString(), Request.Query["conversationId"].ToString());

        if (Request.HasFormContentType)
        {
            var form = await Request.ReadFormAsync(ct);
            logger.LogInformation("iyzico callback form body parsed. FormKeys={FormKeys} Token={Token} ConversationId={ConversationId}",
                string.Join(",", form.Keys), form["token"].ToString(), form["conversationId"].ToString());
            return new IyzicoCallbackRequest(form["token"].ToString(), form["conversationId"].ToString());
        }

        var jsonRequest = await Request.ReadFromJsonAsync<IyzicoCallbackRequest>(cancellationToken: ct);
        logger.LogInformation("iyzico callback json body parsed. Token={Token} ConversationId={ConversationId}",
            jsonRequest?.Token, jsonRequest?.ConversationId);
        return jsonRequest;
    }

    private string BuildFrontendPaymentResultUrl(bool success, Guid? paymentId, Guid? orderId, string? orderNumber, string? message)
    {
        var frontendUrl = (paymentSettings.FrontendUrl ?? "http://localhost:5173").TrimEnd('/');
        var path = success ? "/odeme/basarili" : "/odeme/basarisiz";
        var query = new List<string>();
        if (paymentId.HasValue) query.Add($"paymentId={Uri.EscapeDataString(paymentId.Value.ToString())}");
        if (orderId.HasValue) query.Add($"orderId={Uri.EscapeDataString(orderId.Value.ToString())}");
        if (!string.IsNullOrWhiteSpace(orderNumber)) query.Add($"orderNumber={Uri.EscapeDataString(orderNumber)}");
        if (!string.IsNullOrWhiteSpace(message)) query.Add($"message={Uri.EscapeDataString(message)}");
        return query.Count == 0 ? $"{frontendUrl}{path}" : $"{frontendUrl}{path}?{string.Join("&", query)}";
    }
}

[ApiController]
[JwtAuthorize(Roles = "Admin")]
[Route("api/admin/payments")]
public class AdminPaymentsController(IPaymentService payments) : ControllerBase
{
    [HttpGet] public Task<IReadOnlyList<PaymentDto>> Get([FromQuery] string? status, [FromQuery] string? provider, CancellationToken ct) => payments.GetAdminPaymentsAsync(new PaymentQuery(status, provider), ct);
}
