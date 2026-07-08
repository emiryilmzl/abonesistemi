using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;

namespace SubscriptionCommerce.Application.Interfaces;

public interface IAuthService
{
    Task<ApiResponse<object>> RegisterAsync(RegisterRequest request, CancellationToken ct);
    Task<ApiResponse<AuthResponse>> CompleteRegistrationAsync(CompleteRegistrationRequest request, CancellationToken ct);
    Task<ApiResponse<AuthResponse>> LoginAsync(LoginRequest request, CancellationToken ct);
    Task<ApiResponse<AuthResponse>> RefreshAsync(RefreshTokenRequest request, CancellationToken ct);
    Task<ApiResponse<object>> VerifyEmailAsync(VerifyEmailRequest request, CancellationToken ct);
    Task<ApiResponse<object>> VerifyPhoneAsync(Guid userId, VerifyPhoneRequest request, CancellationToken ct);
    Task<ApiResponse<object>> LogoutAsync(Guid userId, CancellationToken ct);
}

public interface ICatalogService
{
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(bool includeInactive, CancellationToken ct);
    Task<CategoryDto> CreateCategoryAsync(CategoryUpsertRequest request, CancellationToken ct);
    Task<CategoryDto?> UpdateCategoryAsync(Guid id, CategoryUpsertRequest request, CancellationToken ct);
    Task<bool> DeleteCategoryAsync(Guid id, CancellationToken ct);
    Task<IReadOnlyList<ProductDto>> GetProductsAsync(Guid? categoryId, bool includeInactive, CancellationToken ct);
    Task<ProductDto?> GetProductAsync(Guid id, CancellationToken ct);
    Task<ProductDto> CreateProductAsync(ProductUpsertRequest request, CancellationToken ct);
    Task<ProductDto?> UpdateProductAsync(Guid id, ProductUpsertRequest request, CancellationToken ct);
    Task<bool> DeleteProductAsync(Guid id, CancellationToken ct);
    Task<IReadOnlyList<SubscriptionPlanDto>> GetPlansAsync(bool includeInactive, CancellationToken ct);
    Task<SubscriptionPlanDto> CreatePlanAsync(SubscriptionPlanUpsertRequest request, CancellationToken ct);
    Task<SubscriptionPlanDto?> UpdatePlanAsync(Guid id, SubscriptionPlanUpsertRequest request, CancellationToken ct);
    Task<bool> DeletePlanAsync(Guid id, CancellationToken ct);
}

public interface ISubscriptionService
{
    Task<ApiResponse<SubscriptionDto>> StartAsync(Guid userId, StartSubscriptionRequest request, CancellationToken ct);
    Task<ApiResponse<SubscriptionDto?>> GetMineAsync(Guid userId, CancellationToken ct);
    Task<IReadOnlyList<SubscriptionDto>> GetMySubscriptionsAsync(Guid userId, CancellationToken ct);
    Task<ApiResponse<SubscriptionDto>> GetAsync(Guid userId, Guid id, bool isAdmin, CancellationToken ct);
    Task<ApiResponse<SubscriptionDto>> UpdateItemsAsync(Guid userId, UpdateSubscriptionItemsRequest request, CancellationToken ct);
    Task<ApiResponse<object>> PauseAsync(Guid userId, CancellationToken ct);
    Task<ApiResponse<object>> ResumeAsync(Guid userId, CancellationToken ct);
    Task<ApiResponse<object>> CancelAsync(Guid userId, CancellationToken ct);
    Task<ApiResponse<object>> CancelAsync(Guid userId, Guid id, bool isAdmin, CancelSubscriptionRequest request, CancellationToken ct);
    Task<IReadOnlyList<SubscriptionDto>> GetAdminSubscriptionsAsync(string? status, Guid? userId, DateTime? nextPaymentBefore, Guid? productId, CancellationToken ct);
}

public interface IOrderService
{
    Task<IReadOnlyList<OrderDto>> GetMyOrdersAsync(Guid userId, CancellationToken ct);
    Task<OrderDto?> GetMyOrderAsync(Guid userId, Guid id, CancellationToken ct);
    Task<IReadOnlyList<OrderDto>> GetAdminOrdersAsync(CancellationToken ct);
    Task<OrderDto?> GetAdminOrderAsync(Guid id, CancellationToken ct);
    Task<ApiResponse<OrderDto>> UpdateStatusAsync(Guid id, UpdateOrderStatusRequest request, CancellationToken ct);
    Task<ApiResponse<OrderDto>> UpdateShipmentAsync(Guid id, UpdateShipmentRequest request, CancellationToken ct);
}

public interface IPaymentService
{
    Task<ApiResponse<CheckoutResponse>> CheckoutAsync(Guid userId, CheckoutRequest request, CancellationToken ct);
    Task<ApiResponse<CartCheckoutResponse>> InitializeCartCheckoutAsync(Guid userId, CartCheckoutRequest request, CancellationToken ct);
    Task<ApiResponse<PaymentDto>> CompleteProviderPaymentAsync(string provider, string token, string? conversationId, CancellationToken ct);
    Task<ApiResponse<PaymentDto>> HandleWebhookAsync(string provider, IyzicoWebhookRequest request, CancellationToken ct);
    Task<ApiResponse<PaymentDto>> RenewAsync(Guid subscriptionId, CancellationToken ct);
    Task<IReadOnlyList<PaymentDto>> GetMyHistoryAsync(Guid userId, CancellationToken ct);
    Task<IReadOnlyList<PaymentDto>> GetAdminPaymentsAsync(PaymentQuery query, CancellationToken ct);
    Task<IReadOnlyList<SavedCardDto>> GetSavedCardsAsync(Guid userId, CancellationToken ct);
}

public interface IDiscountService
{
    Task<DiscountValidationDto> ValidateAsync(Guid? userId, ValidateDiscountCodeRequest request, CancellationToken ct);
    Task<IReadOnlyList<DiscountCodeDto>> GetAsync(CancellationToken ct);
    Task<DiscountCodeDto> CreateAsync(DiscountCodeUpsertRequest request, CancellationToken ct);
    Task<DiscountCodeDto?> UpdateAsync(Guid id, DiscountCodeUpsertRequest request, CancellationToken ct);
    Task<bool> DeleteAsync(Guid id, CancellationToken ct);
}

public interface IPaymentProvider
{
    string Name { get; }
    bool UsesRedirectCheckout { get; }
    Task<PaymentProviderResult> InitializeCheckoutAsync(PaymentInitializeRequest request, CancellationToken ct);
    Task<ProviderCallbackResult> RetrieveCheckoutResultAsync(string token, string? conversationId, CancellationToken ct);
    Task<PaymentProviderResult> ChargeSavedCardAsync(PaymentCaptureRequest request, CancellationToken ct);
    Task<bool> VerifyWebhookAsync(IyzicoWebhookRequest request, CancellationToken ct);
}

public interface ISubscriptionRenewalJob
{
    Task ProcessDueRenewalsAsync(CancellationToken ct = default);
}

public interface IVerificationSender
{
    Task SendEmailVerificationAsync(string email, string token, CancellationToken ct);
    Task SendPhoneVerificationAsync(string phoneNumber, string code, CancellationToken ct);
}
