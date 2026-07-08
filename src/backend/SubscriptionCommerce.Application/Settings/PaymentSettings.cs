namespace SubscriptionCommerce.Application.Settings;

public class PaymentSettings
{
    public string Provider { get; set; } = "Mock";
    public string? IyzicoApiKey { get; set; }
    public string? IyzicoSecretKey { get; set; }
    public string? IyzicoBaseUrl { get; set; }
    public string? CallbackUrl { get; set; }
    public string FrontendUrl { get; set; } = "http://localhost:5173";
    public string? WebhookSecret { get; set; }
    public string Currency { get; set; } = "TRY";
    public string Locale { get; set; } = "tr";
    public int MaxRetryCount { get; set; } = 3;
    public bool AllowSavedCards { get; set; } = true;
}
