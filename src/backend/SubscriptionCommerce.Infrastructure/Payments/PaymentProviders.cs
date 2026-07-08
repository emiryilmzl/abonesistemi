using System.Globalization;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Logging;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Application.Settings;

namespace SubscriptionCommerce.Infrastructure.Payments;

public class MockPaymentProvider : IPaymentProvider
{
    public string Name => "Mock";
    public bool UsesRedirectCheckout => false;

    public Task<PaymentProviderResult> InitializeCheckoutAsync(PaymentInitializeRequest request, CancellationToken ct)
    {
        var succeeds = !string.Equals(request.CardToken, "fail", StringComparison.OrdinalIgnoreCase);
        var result = succeeds
            ? new PaymentProviderResult(true, $"mock_{Guid.NewGuid():N}", $"mock_tx_{Guid.NewGuid():N}", request.ConversationId, null, null, null, null)
            : new PaymentProviderResult(false, null, null, request.ConversationId, null, null, null, "Mock provider rejected payment.");
        return Task.FromResult(result);
    }

    public Task<ProviderCallbackResult> RetrieveCheckoutResultAsync(string token, string? conversationId, CancellationToken ct) =>
        Task.FromResult(new ProviderCallbackResult(true, $"mock_{Guid.NewGuid():N}", $"mock_tx_{Guid.NewGuid():N}", conversationId, token, null));

    public Task<PaymentProviderResult> ChargeSavedCardAsync(PaymentCaptureRequest request, CancellationToken ct)
    {
        var succeeds = !string.Equals(request.CardToken, "fail", StringComparison.OrdinalIgnoreCase);
        var result = succeeds
            ? new PaymentProviderResult(true, $"mock_{Guid.NewGuid():N}", $"mock_tx_{Guid.NewGuid():N}", request.ConversationId, null, null, null, null)
            : new PaymentProviderResult(false, null, null, request.ConversationId, null, null, null, "Mock renewal payment failed.");
        return Task.FromResult(result);
    }

    public Task<bool> VerifyWebhookAsync(IyzicoWebhookRequest request, CancellationToken ct) => Task.FromResult(true);
}

public class IyzicoPaymentProvider(HttpClient httpClient, IOptions<PaymentSettings> options, ILogger<IyzicoPaymentProvider> logger) : IPaymentProvider
{
    private readonly PaymentSettings settings = options.Value;
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public string Name => "Iyzico";
    public bool UsesRedirectCheckout => true;

    public async Task<PaymentProviderResult> InitializeCheckoutAsync(PaymentInitializeRequest request, CancellationToken ct)
    {
        EnsureConfigured();
        var path = "/payment/iyzipos/checkoutform/initialize/auth/ecom";
        var body = new
        {
            locale = settings.Locale,
            conversationId = request.ConversationId,
            price = Money(request.Amount),
            paidPrice = Money(request.Amount),
            currency = request.Currency,
            basketId = request.SubscriptionId.ToString("N"),
            paymentGroup = "PRODUCT",
            callbackUrl = request.CallbackUrl,
            enabledInstallments = new[] { 1 },
            buyer = new
            {
                id = request.UserId.ToString("N"),
                name = request.BuyerName,
                surname = ".",
                gsmNumber = request.Address?.PhoneNumber,
                email = request.BuyerEmail,
                identityNumber = "11111111111",
                registrationAddress = request.Address?.Line1 ?? "N/A",
                city = request.Address?.City ?? "N/A",
                country = request.Address?.Country ?? "Turkey",
                zipCode = request.Address?.PostalCode ?? "00000"
            },
            shippingAddress = AddressObject(request),
            billingAddress = AddressObject(request),
            basketItems = request.Items.Select((item, index) => new
            {
                id = $"{request.PaymentId:N}-{index}",
                name = item.ProductName,
                category1 = "Subscription",
                itemType = "PHYSICAL",
                price = Money(item.UnitPrice * item.Quantity)
            }).ToArray(),
            cardUserKey = request.CardToken,
            forceThreeDS = 0
        };

        logger.LogInformation("iyzico initialize request sending. CallbackUrl={CallbackUrl} ConversationId={ConversationId} BasketId={BasketId}",
            request.CallbackUrl, request.ConversationId, request.SubscriptionId);
        var response = await SendAsync(path, body, ct);
        logger.LogInformation("iyzico initialize response received. Status={Status} ConversationId={ConversationId} CheckoutFormContent={HasCheckoutFormContent} Token={HasToken} PaymentPageUrl={HasPaymentPageUrl}",
            response.Status, response.ConversationId ?? request.ConversationId, !string.IsNullOrWhiteSpace(response.CheckoutFormContent), !string.IsNullOrWhiteSpace(response.Token), !string.IsNullOrWhiteSpace(response.PaymentPageUrl));

        if (!IsSuccessStatus(response))
            return new(false, null, null, request.ConversationId, response.Token, response.CheckoutFormContent, response.PaymentPageUrl, response.ErrorMessage ?? "iyzico checkout initialize failed.");

        return new(true, null, null, response.ConversationId ?? request.ConversationId, response.Token, response.CheckoutFormContent, response.PaymentPageUrl, null);
    }

    public async Task<ProviderCallbackResult> RetrieveCheckoutResultAsync(string token, string? conversationId, CancellationToken ct)
    {
        EnsureConfigured();
        var path = "/payment/iyzipos/checkoutform/auth/ecom/detail";
        logger.LogInformation("iyzico checkout retrieve request sending. Token={TokenPresent} ConversationId={ConversationId}", !string.IsNullOrWhiteSpace(token), conversationId);
        var response = await SendAsync(path, new { locale = settings.Locale, conversationId, token }, ct);
        var success = IsSuccessStatus(response) && string.Equals(response.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase);
        logger.LogInformation("iyzico checkout retrieve response received. Status={Status} PaymentStatus={PaymentStatus} Success={Success} ConversationId={ConversationId} PaymentId={PaymentId}",
            response.Status, response.PaymentStatus, success, response.ConversationId ?? conversationId, response.PaymentId);

        return new ProviderCallbackResult(
            success,
            response.PaymentId,
            response.PaymentId,
            response.ConversationId ?? conversationId,
            token,
            success ? null : response.ErrorMessage ?? response.PaymentStatus ?? "iyzico payment failed.",
            response.CardToken,
            response.CardUserKey,
            response.LastFourDigits,
            response.CardAssociation,
            response.BinNumber);
    }

    public async Task<PaymentProviderResult> ChargeSavedCardAsync(PaymentCaptureRequest request, CancellationToken ct)
    {
        EnsureConfigured();
        if (string.IsNullOrWhiteSpace(request.CardToken) || string.IsNullOrWhiteSpace(request.CardUserKey))
            return new(false, null, null, request.ConversationId, null, null, null, "No saved card token is available for renewal.");

        var path = "/payment/auth";
        var body = new
        {
            locale = settings.Locale,
            conversationId = request.ConversationId,
            price = Money(request.Amount),
            paidPrice = Money(request.Amount),
            currency = request.Currency,
            installment = 1,
            basketId = request.SubscriptionId.ToString("N"),
            paymentChannel = "WEB",
            paymentGroup = "PRODUCT",
            paymentCard = new
            {
                cardToken = request.CardToken,
                cardUserKey = request.CardUserKey
            },
            buyer = new
            {
                id = request.UserId.ToString("N"),
                name = "Subscription",
                surname = "Customer",
                email = "customer@example.local",
                identityNumber = "11111111111",
                registrationAddress = "N/A",
                city = "N/A",
                country = "Turkey"
            },
            shippingAddress = new { contactName = "Subscription Customer", city = "N/A", country = "Turkey", address = "N/A" },
            billingAddress = new { contactName = "Subscription Customer", city = "N/A", country = "Turkey", address = "N/A" },
            basketItems = new[] { new { id = request.SubscriptionId.ToString("N"), name = "Subscription Renewal", category1 = "Subscription", itemType = "PHYSICAL", price = Money(request.Amount) } }
        };

        var response = await SendAsync(path, body, ct);
        var success = IsSuccessStatus(response) && string.Equals(response.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase);
        return new(success, response.PaymentId, response.PaymentId, response.ConversationId ?? request.ConversationId, null, null, null, success ? null : response.ErrorMessage ?? "iyzico saved card payment failed.");
    }

    public Task<bool> VerifyWebhookAsync(IyzicoWebhookRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(settings.WebhookSecret))
            return Task.FromResult(true);

        var expected = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(settings.WebhookSecret), Encoding.UTF8.GetBytes($"{request.Token}|{request.PaymentId}|{request.ConversationId}|{request.Status}"))).ToLowerInvariant();
        return Task.FromResult(string.Equals(expected, request.Signature, StringComparison.OrdinalIgnoreCase));
    }

    private async Task<IyzicoApiResponse> SendAsync(string path, object body, CancellationToken ct)
    {
        var baseUrl = settings.IyzicoBaseUrl!.TrimEnd('/');
        var json = JsonSerializer.Serialize(body, JsonOptions);
        using var message = new HttpRequestMessage(HttpMethod.Post, $"{baseUrl}{path}");
        message.Content = new StringContent(json, Encoding.UTF8, "application/json");
        AddAuthorizationHeaders(message, path, json);
        var response = await httpClient.SendAsync(message, ct);
        var payload = await response.Content.ReadAsStringAsync(ct);
        var parsed = JsonSerializer.Deserialize<IyzicoApiResponse>(payload, JsonOptions) ?? new IyzicoApiResponse();
        if (!response.IsSuccessStatusCode && string.IsNullOrWhiteSpace(parsed.ErrorMessage))
            parsed.ErrorMessage = $"iyzico HTTP {(int)response.StatusCode}";
        return parsed;
    }

    private void AddAuthorizationHeaders(HttpRequestMessage message, string path, string body)
    {
        // TODO: Verify the IYZWSv2 signature against the merchant's sandbox account before production cutover.
        var randomKey = $"{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}{Guid.NewGuid():N}";
        var payload = randomKey + path + body;
        var signature = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(settings.IyzicoSecretKey!), Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();
        var authorization = Convert.ToBase64String(Encoding.UTF8.GetBytes($"apiKey:{settings.IyzicoApiKey}&randomKey:{randomKey}&signature:{signature}"));
        message.Headers.TryAddWithoutValidation("Authorization", $"IYZWSv2 {authorization}");
        message.Headers.TryAddWithoutValidation("x-iyzi-rnd", randomKey);
    }

    private void EnsureConfigured()
    {
        if (string.IsNullOrWhiteSpace(settings.IyzicoApiKey) ||
            string.IsNullOrWhiteSpace(settings.IyzicoSecretKey) ||
            string.IsNullOrWhiteSpace(settings.IyzicoBaseUrl) ||
            string.IsNullOrWhiteSpace(settings.CallbackUrl))
            throw new InvalidOperationException("Iyzico payment provider is selected, but PaymentSettings:IyzicoApiKey, IyzicoSecretKey, IyzicoBaseUrl, and CallbackUrl must be configured.");
    }

    private static object AddressObject(PaymentInitializeRequest request) => new
    {
        contactName = request.Address?.ContactName ?? request.BuyerName,
        city = request.Address?.City ?? "N/A",
        country = request.Address?.Country ?? "Turkey",
        address = request.Address?.Line1 ?? "N/A",
        zipCode = request.Address?.PostalCode ?? "00000"
    };

    private static string Money(decimal amount) => amount.ToString("0.00", CultureInfo.InvariantCulture);
    private static bool IsSuccessStatus(IyzicoApiResponse response) => string.Equals(response.Status, "success", StringComparison.OrdinalIgnoreCase);

    private sealed class IyzicoApiResponse
    {
        public string? Status { get; set; }
        public string? ErrorMessage { get; set; }
        public string? ConversationId { get; set; }
        public string? Token { get; set; }
        public string? CheckoutFormContent { get; set; }
        public string? PaymentPageUrl { get; set; }
        public string? PaymentStatus { get; set; }
        public string? PaymentId { get; set; }
        public string? CardToken { get; set; }
        public string? CardUserKey { get; set; }
        public string? BinNumber { get; set; }
        public string? LastFourDigits { get; set; }
        public string? CardAssociation { get; set; }
    }
}
