using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Security.Cryptography;
using System.Text;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Application.Settings;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Domain.Enums;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class PaymentService(ApplicationDbContext db, IPaymentProvider paymentProvider, IDiscountService discountService, IOptions<PaymentSettings> paymentOptions, UserManager<AppUser> userManager, ILogger<PaymentService> logger) : IPaymentService
{
    private readonly PaymentSettings settings = paymentOptions.Value;

    public async Task<ApiResponse<CheckoutResponse>> CheckoutAsync(Guid userId, CheckoutRequest request, CancellationToken ct)
    {
        var subscription = await LoadSubscriptionAsync(request.SubscriptionId, userId, ct);
        if (subscription?.Plan is null) return ApiResponse<CheckoutResponse>.Fail("Subscription was not found.");

        var pricing = await CalculatePricingAsync(userId, subscription, request.DiscountCode, ct);
        if (!pricing.Success) return ApiResponse<CheckoutResponse>.Fail(pricing.Message ?? "Payment pricing failed.");

        var payment = new Payment
        {
            UserId = userId,
            SubscriptionId = subscription.Id,
            Amount = pricing.Total,
            Currency = settings.Currency,
            Status = PaymentStatus.Pending,
            PaymentType = PaymentType.SubscriptionInitial,
            Provider = paymentProvider.Name,
            DiscountCodeId = pricing.Discount?.Id,
            ProviderConversationId = $"pay_{Guid.NewGuid():N}"
        };
        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);

        var user = await userManager.FindByIdAsync(userId.ToString());
        var initRequest = BuildInitializeRequest(payment, subscription, user, request.CardToken, request.SaveCard);
        var providerResult = await paymentProvider.InitializeCheckoutAsync(initRequest, ct);

        payment.ProviderPaymentId = providerResult.ProviderPaymentId;
        payment.ProviderTransactionId = providerResult.ProviderTransactionId;
        payment.ProviderConversationId = providerResult.ProviderConversationId ?? payment.ProviderConversationId;
        payment.ProviderToken = providerResult.ProviderToken;
        payment.FailureReason = providerResult.FailureReason;

        if (paymentProvider.UsesRedirectCheckout)
        {
            await db.SaveChangesAsync(ct);
            return ApiResponse<CheckoutResponse>.Ok(new CheckoutResponse(payment.ToDto(), providerResult.CheckoutFormContent, providerResult.PaymentPageUrl, providerResult.ProviderToken), "Payment initialized.");
        }

        if (providerResult.Success)
        {
            await CompleteSuccessfulPaymentAsync(payment, subscription, providerResult, pricing.Subtotal, pricing.DiscountAmount, pricing.Discount?.Code, ct);
            return ApiResponse<CheckoutResponse>.Ok(new CheckoutResponse(payment.ToDto(), null, null, null), "Payment succeeded.");
        }

        await MarkPaymentFailedAsync(payment, subscription, providerResult.FailureReason ?? "Payment failed.", ct);
        return ApiResponse<CheckoutResponse>.Fail(providerResult.FailureReason ?? "Payment failed.");
    }

    public async Task<ApiResponse<CartCheckoutResponse>> InitializeCartCheckoutAsync(Guid userId, CartCheckoutRequest request, CancellationToken ct)
    {
        if (request.Items.Count == 0)
            return ApiResponse<CartCheckoutResponse>.Fail("Cart is empty.");
        if (request.Items.Any(x => x.Quantity <= 0 || x.UnitPrice <= 0))
            return ApiResponse<CartCheckoutResponse>.Fail("Cart contains invalid items.");
        if (request.Totals.GrandTotal <= 0)
            return ApiResponse<CartCheckoutResponse>.Fail("Cart total is invalid.");
        if (string.IsNullOrWhiteSpace(request.Address.FullName) ||
            string.IsNullOrWhiteSpace(request.Address.Phone) ||
            string.IsNullOrWhiteSpace(request.Address.City) ||
            string.IsNullOrWhiteSpace(request.Address.FullAddress))
            return ApiResponse<CartCheckoutResponse>.Fail("Delivery address is incomplete.");

        var user = await EnsureCheckoutUserAsync(userId, request, ct);
        var itemDtos = request.Items
            .Select(x => new OrderItemDto(x.ProductName, x.UnitPrice, x.Quantity))
            .ToList();
        var itemTotal = itemDtos.Sum(x => x.UnitPrice * x.Quantity);
        var extraTotal = request.Totals.GrandTotal - itemTotal;
        if (extraTotal > 0)
            itemDtos.Add(new OrderItemDto("Kargo ve Vergiler", extraTotal, 1));

        var paymentId = Guid.NewGuid();
        var cartId = Guid.NewGuid();
        var orderId = Guid.NewGuid();
        var addressId = Guid.NewGuid();
        var conversationId = $"cart_{Guid.NewGuid():N}";

        var shippingAddress = new Address
        {
            Id = addressId,
            UserId = user.Id,
            Title = string.IsNullOrWhiteSpace(request.Address.Title) ? "Teslimat Adresi" : request.Address.Title,
            ContactName = request.Address.FullName,
            Line1 = request.Address.FullAddress,
            District = request.Address.District,
            City = request.Address.City,
            Country = "Turkey",
            PostalCode = "00000",
            PhoneNumber = request.Address.Phone,
            IsDefault = request.Address.IsDefault
        };

        var order = new Order
        {
            Id = orderId,
            UserId = user.Id,
            PaymentId = paymentId,
            AddressId = addressId,
            Status = OrderStatus.PendingPayment,
            OrderNumber = await GenerateUniqueOrderNumberAsync(ct),
            Subtotal = request.Totals.Subtotal,
            DiscountAmount = request.Totals.DiscountTotal,
            Total = request.Totals.GrandTotal
        };
        foreach (var item in request.Items)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = ProductIdFromCartItem(item.ProductId),
                ProductName = item.ProductName,
                UnitPrice = item.UnitPrice,
                Quantity = item.Quantity
            });
        }

        var payment = new Payment
        {
            Id = paymentId,
            UserId = user.Id,
            SubscriptionId = null,
            OrderId = orderId,
            Amount = request.Totals.GrandTotal,
            Currency = settings.Currency,
            Status = PaymentStatus.Pending,
            PaymentType = string.Equals(request.PurchaseType, "AUTOSHIP", StringComparison.OrdinalIgnoreCase)
                ? PaymentType.SubscriptionInitial
                : PaymentType.OneTime,
            Provider = paymentProvider.Name,
            ProviderConversationId = conversationId
        };
        db.Addresses.Add(shippingAddress);
        db.Orders.Add(order);
        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Cart payment pending records saved. OrderId={OrderId} OrderNumber={OrderNumber} PaymentId={PaymentId} UserId={UserId} ConversationId={ConversationId}",
            order.Id, order.OrderNumber, payment.Id, user.Id, conversationId);

        var address = new AddressDto(
            Guid.NewGuid(),
            request.Address.Title,
            request.Address.FullName,
            request.Address.FullAddress,
            request.Address.District,
            request.Address.District,
            request.Address.City,
            "Turkey",
            "00000",
            request.Address.Phone,
            request.Address.IsDefault);

        var initRequest = new PaymentInitializeRequest(
            paymentId,
            user.Id,
            cartId,
            request.Totals.GrandTotal,
            settings.Currency,
            conversationId,
            settings.CallbackUrl ?? string.Empty,
            null,
            settings.AllowSavedCards && (request.SaveCard || string.Equals(request.PurchaseType, "AUTOSHIP", StringComparison.OrdinalIgnoreCase)),
            string.IsNullOrWhiteSpace(user.FullName) ? request.Address.FullName : user.FullName,
            string.IsNullOrWhiteSpace(user.Email) ? "sandbox-customer@example.com" : user.Email,
            address,
            itemDtos);

        logger.LogInformation("iyzico cart checkout initialize starting. CallbackUrl={CallbackUrl} ConversationId={ConversationId} PaymentId={PaymentId} OrderId={OrderId} CartId={CartId} Persisted={Persisted}",
            initRequest.CallbackUrl, initRequest.ConversationId, initRequest.PaymentId, payment.OrderId, initRequest.SubscriptionId, true);

        var providerResult = await paymentProvider.InitializeCheckoutAsync(initRequest, ct);
        logger.LogInformation("iyzico cart checkout initialize finished. Status={Success} ConversationId={ConversationId} Token={ProviderToken} CheckoutFormContent={HasCheckoutFormContent} PaymentRecordSaved={PaymentRecordSaved}",
            providerResult.Success, providerResult.ProviderConversationId ?? conversationId, providerResult.ProviderToken, !string.IsNullOrWhiteSpace(providerResult.CheckoutFormContent), true);

        payment.ProviderPaymentId = providerResult.ProviderPaymentId;
        payment.ProviderTransactionId = providerResult.ProviderTransactionId;
        payment.ProviderConversationId = providerResult.ProviderConversationId ?? payment.ProviderConversationId;
        payment.ProviderToken = providerResult.ProviderToken;
        payment.FailureReason = providerResult.FailureReason;
        await db.SaveChangesAsync(ct);
        logger.LogInformation("iyzico provider token saved to payment. PaymentId={PaymentId} OrderId={OrderId} ProviderToken={ProviderToken} ConversationId={ConversationId}",
            payment.Id, payment.OrderId, payment.ProviderToken, payment.ProviderConversationId);

        if (!providerResult.Success && string.IsNullOrWhiteSpace(providerResult.CheckoutFormContent) && string.IsNullOrWhiteSpace(providerResult.PaymentPageUrl))
            return ApiResponse<CartCheckoutResponse>.Fail(providerResult.FailureReason ?? "iyzico checkout initialize failed.");

        return ApiResponse<CartCheckoutResponse>.Ok(new CartCheckoutResponse(
            providerResult.CheckoutFormContent,
            providerResult.PaymentPageUrl,
            providerResult.ProviderToken,
            providerResult.ProviderConversationId ?? conversationId), "iyzico checkout initialized.");
    }

    public async Task<ApiResponse<PaymentDto>> CompleteProviderPaymentAsync(string provider, string token, string? conversationId, CancellationToken ct)
    {
        logger.LogInformation("Provider payment callback processing started. Provider={Provider} Token={TokenPresent} ConversationId={ConversationId}",
            provider, !string.IsNullOrWhiteSpace(token), conversationId);

        var payment = await db.Payments
            .Include(x => x.DiscountCode)
            .FirstOrDefaultAsync(x => x.Provider == provider && x.ProviderToken == token, ct);
        if (payment is null)
        {
            logger.LogWarning("Provider payment callback could not match payment. Provider={Provider} Token={TokenPresent} ConversationId={ConversationId}",
                provider, !string.IsNullOrWhiteSpace(token), conversationId);
            return ApiResponse<PaymentDto>.Fail("Payment was not found for provider token.");
        }

        logger.LogInformation("Provider payment callback matched payment. PaymentId={PaymentId} OrderId={OrderId} StoredConversationId={StoredConversationId} IncomingConversationId={IncomingConversationId} Status={Status}",
            payment.Id, payment.OrderId, payment.ProviderConversationId, conversationId, payment.Status);

        if (payment.Status == PaymentStatus.Success)
            return ApiResponse<PaymentDto>.Ok(payment.ToDto(), "Payment callback already processed.");

        var result = await paymentProvider.RetrieveCheckoutResultAsync(token, conversationId ?? payment.ProviderConversationId, ct);
        logger.LogInformation("Provider payment retrieve finished. PaymentId={PaymentId} Success={Success} ProviderPaymentId={ProviderPaymentId} ConversationId={ConversationId}",
            payment.Id, result.Success, result.ProviderPaymentId, result.ProviderConversationId);

        payment.ProviderPaymentId = result.ProviderPaymentId;
        payment.ProviderTransactionId = result.ProviderTransactionId;
        payment.ProviderConversationId = result.ProviderConversationId ?? payment.ProviderConversationId;

        if (!payment.SubscriptionId.HasValue)
        {
            if (result.Success)
            {
                await CompleteSuccessfulCartPaymentAsync(payment, result, token, ct);
                logger.LogInformation("Cart payment callback completed successfully. PaymentId={PaymentId} Status={Status}", payment.Id, payment.Status);
                return ApiResponse<PaymentDto>.Ok(payment.ToDto());
            }

            await MarkPaymentFailedAsync(payment, result.FailureReason ?? "Provider payment failed.", ct);
            logger.LogWarning("Cart payment callback failed. PaymentId={PaymentId} Reason={Reason}", payment.Id, result.FailureReason);
            return ApiResponse<PaymentDto>.Fail(result.FailureReason ?? "Provider payment failed.");
        }

        var subscription = await LoadSubscriptionAsync(payment.SubscriptionId.Value, payment.UserId, ct);
        if (subscription?.Plan is null) return ApiResponse<PaymentDto>.Fail("Subscription was not found.");

        var pricing = await CalculatePricingAsync(payment.UserId, subscription, payment.DiscountCode?.Code, ct);
        if (result.Success)
        {
            await CompleteSuccessfulPaymentAsync(payment, subscription, new PaymentProviderResult(true, result.ProviderPaymentId, result.ProviderTransactionId, result.ProviderConversationId, token, null, null, null, result.ProviderCardToken, result.ProviderCardUserKey, result.LastFourDigits, result.CardBrand, result.BinNumber), pricing.Subtotal, pricing.DiscountAmount, pricing.Discount?.Code, ct);
            logger.LogInformation("Subscription payment callback completed successfully. PaymentId={PaymentId} OrderId={OrderId} Status={Status}", payment.Id, payment.OrderId, payment.Status);
            return ApiResponse<PaymentDto>.Ok(payment.ToDto());
        }

        await MarkPaymentFailedAsync(payment, subscription, result.FailureReason ?? "Provider payment failed.", ct);
        logger.LogWarning("Subscription payment callback failed. PaymentId={PaymentId} Reason={Reason}", payment.Id, result.FailureReason);
        return ApiResponse<PaymentDto>.Fail(result.FailureReason ?? "Provider payment failed.");
    }

    public async Task<ApiResponse<PaymentDto>> HandleWebhookAsync(string provider, IyzicoWebhookRequest request, CancellationToken ct)
    {
        if (!await paymentProvider.VerifyWebhookAsync(request, ct))
            return ApiResponse<PaymentDto>.Fail("Webhook verification failed.");
        if (string.IsNullOrWhiteSpace(request.Token))
            return ApiResponse<PaymentDto>.Fail("Webhook token is missing.");
        return await CompleteProviderPaymentAsync(provider, request.Token, request.ConversationId, ct);
    }

    public async Task<IReadOnlyList<PaymentDto>> GetMyHistoryAsync(Guid userId, CancellationToken ct) =>
        await db.Payments.Where(x => x.UserId == userId).OrderByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToListAsync(ct);

    public async Task<IReadOnlyList<SavedCardDto>> GetSavedCardsAsync(Guid userId, CancellationToken ct) =>
        await db.SavedCards
            .Where(x => x.UserId == userId && x.IsActive)
            .OrderByDescending(x => x.IsDefault)
            .ThenByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto())
            .ToListAsync(ct);

    public async Task<IReadOnlyList<PaymentDto>> GetAdminPaymentsAsync(PaymentQuery query, CancellationToken ct)
    {
        var payments = db.Payments.AsQueryable();
        if (Enum.TryParse<PaymentStatus>(query.Status, true, out var status))
            payments = payments.Where(x => x.Status == status);
        if (!string.IsNullOrWhiteSpace(query.Provider))
            payments = payments.Where(x => x.Provider == query.Provider);
        return await payments.OrderByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToListAsync(ct);
    }

    public async Task<ApiResponse<PaymentDto>> RenewAsync(Guid subscriptionId, CancellationToken ct)
    {
        var subscription = await LoadSubscriptionAsync(subscriptionId, null, ct);
        if (subscription?.Plan is null) return ApiResponse<PaymentDto>.Fail("Subscription was not found.");
        var amount = subscription.NextPaymentAmount ?? (subscription.BillingPeriod == BillingPeriod.Monthly ? subscription.Plan.MonthlyPrice : subscription.Plan.YearlyPrice);
        var payment = new Payment
        {
            UserId = subscription.UserId,
            SubscriptionId = subscription.Id,
            Amount = amount,
            Currency = settings.Currency,
            Status = PaymentStatus.Pending,
            PaymentType = PaymentType.SubscriptionRenewal,
            Provider = paymentProvider.Name,
            ProviderConversationId = $"ren_{Guid.NewGuid():N}"
        };
        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);

        var result = await paymentProvider.ChargeSavedCardAsync(new PaymentCaptureRequest(payment.Id, subscription.UserId, subscription.Id, amount, settings.Currency, payment.ProviderConversationId, subscription.ProviderCardToken, subscription.ProviderCardUserKey), ct);
        payment.ProviderPaymentId = result.ProviderPaymentId;
        payment.ProviderTransactionId = result.ProviderTransactionId;

        if (result.Success)
        {
            await CompleteSuccessfulPaymentAsync(payment, subscription, result, amount, 0, null, ct);
            return ApiResponse<PaymentDto>.Ok(payment.ToDto());
        }

        await MarkPaymentFailedAsync(payment, subscription, result.FailureReason ?? "Renewal payment failed.", ct);
        return ApiResponse<PaymentDto>.Fail(result.FailureReason ?? "Renewal payment failed.");
    }

    private async Task<Subscription?> LoadSubscriptionAsync(Guid subscriptionId, Guid? userId, CancellationToken ct)
    {
        var query = db.Subscriptions
            .Include(x => x.Plan)
            .Include(x => x.Address)
            .Include(x => x.Items).ThenInclude(x => x.Product)
            .Where(x => x.Id == subscriptionId);
        if (userId.HasValue) query = query.Where(x => x.UserId == userId);
        return await query.FirstOrDefaultAsync(ct);
    }

    private async Task<AppUser> EnsureCheckoutUserAsync(Guid userId, CartCheckoutRequest request, CancellationToken ct)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is not null) return user;

        var email = $"checkout-{userId:N}@sandbox.example.com";
        user = new AppUser
        {
            Id = userId,
            UserName = email,
            NormalizedUserName = email.ToUpperInvariant(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            EmailConfirmed = true,
            FullName = request.Address.FullName,
            PhoneNumber = request.Address.Phone,
            PhoneNumberConfirmed = true,
            IsPhoneVerified = true
        };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Synthetic checkout user created for persisted payment flow. UserId={UserId} Email={Email}", user.Id, user.Email);
        return user;
    }

    private PaymentInitializeRequest BuildInitializeRequest(Payment payment, Subscription subscription, AppUser? user, string? cardToken, bool saveCard)
    {
        var callbackUrl = settings.CallbackUrl ?? string.Empty;
        var address = subscription.Address is null ? null : new AddressDto(subscription.Address.Id, subscription.Address.Title, subscription.Address.ContactName, subscription.Address.Line1, subscription.Address.Line2, subscription.Address.District, subscription.Address.City, subscription.Address.Country, subscription.Address.PostalCode, subscription.Address.PhoneNumber, subscription.Address.IsDefault);
        var items = subscription.Items.Where(x => x.Product is not null).Select(x => new OrderItemDto(x.Product!.Name, x.Product.Price, x.Quantity)).ToList();
        return new PaymentInitializeRequest(payment.Id, payment.UserId, subscription.Id, payment.Amount, payment.Currency, payment.ProviderConversationId!, callbackUrl, cardToken, settings.AllowSavedCards && saveCard, user?.FullName ?? "Subscription Customer", user?.Email ?? "sandbox-customer@example.com", address, items);
    }

    private async Task<(bool Success, string? Message, decimal Subtotal, decimal DiscountAmount, decimal Total, DiscountCode? Discount)> CalculatePricingAsync(Guid userId, Subscription subscription, string? discountCode, CancellationToken ct)
    {
        var subtotal = subscription.BillingPeriod == BillingPeriod.Monthly ? subscription.Plan!.MonthlyPrice : subscription.Plan!.YearlyPrice;
        DiscountCode? discount = null;
        decimal discountAmount = 0;
        if (!string.IsNullOrWhiteSpace(discountCode))
        {
            var validation = await discountService.ValidateAsync(userId, new ValidateDiscountCodeRequest(discountCode, subscription.BillingPeriod, subtotal), ct);
            if (!validation.IsValid) return (false, validation.Message, subtotal, 0, subtotal, null);
            discount = await db.DiscountCodes.FirstAsync(x => x.Code == discountCode.ToUpper(), ct);
            discountAmount = validation.DiscountAmount;
        }
        return (true, null, subtotal, discountAmount, Math.Max(0, subtotal - discountAmount), discount);
    }

    private async Task CompleteSuccessfulPaymentAsync(Payment payment, Subscription subscription, PaymentProviderResult result, decimal subtotal, decimal discountAmount, string? discountCode, CancellationToken ct)
    {
        payment.Status = PaymentStatus.Success;
        payment.PaidAt = DateTime.UtcNow;
        payment.FailureReason = null;
        payment.ProviderPaymentId = result.ProviderPaymentId ?? payment.ProviderPaymentId;
        payment.ProviderTransactionId = result.ProviderTransactionId ?? payment.ProviderTransactionId;
        payment.ProviderConversationId = result.ProviderConversationId ?? payment.ProviderConversationId;

        subscription.Status = SubscriptionStatus.Active;
        subscription.PaymentProvider = payment.Provider;
        subscription.FailedPaymentAttempts = 0;
        subscription.RetryCount = 0;
        subscription.LastPaymentDate = payment.PaidAt;
        subscription.LastPaymentFailureReason = null;
        subscription.NextPaymentAmount = subscription.BillingPeriod == BillingPeriod.Monthly ? subscription.Plan!.MonthlyPrice : subscription.Plan!.YearlyPrice;
        subscription.RenewalDate = subscription.BillingPeriod == BillingPeriod.Monthly ? AddMonth(DateTime.UtcNow, subscription.RenewalDay) : DateTime.UtcNow.AddYears(1);

        var savedCard = await SaveProviderCardReferenceAsync(payment.UserId, payment.Provider, result.ProviderCardToken, result.ProviderCardUserKey, result.BinNumber, result.LastFourDigits, result.CardBrand, ct);
        if (savedCard is not null)
        {
            subscription.ProviderCardToken = result.ProviderCardToken;
            subscription.ProviderCardUserKey = result.ProviderCardUserKey;
            subscription.SavedCard = savedCard;
        }

        if (payment.OrderId is null && !await db.Orders.AnyAsync(x => x.PaymentId == payment.Id, ct))
        {
            var order = CreateOrder(subscription, payment, subtotal, discountAmount, discountCode, await GenerateUniqueOrderNumberAsync(ct));
            db.Orders.Add(order);
            await db.SaveChangesAsync(ct);
            payment.OrderId = order.Id;
        }

        if (payment.DiscountCodeId.HasValue && !await db.DiscountCodeUsages.AnyAsync(x => x.PaymentId == payment.Id, ct))
            db.DiscountCodeUsages.Add(new DiscountCodeUsage { DiscountCodeId = payment.DiscountCodeId.Value, UserId = payment.UserId, PaymentId = payment.Id });

        await db.SaveChangesAsync(ct);
    }

    private async Task CompleteSuccessfulCartPaymentAsync(Payment payment, ProviderCallbackResult result, string token, CancellationToken ct)
    {
        payment.Status = PaymentStatus.Success;
        payment.PaidAt = DateTime.UtcNow;
        payment.FailureReason = null;
        payment.ProviderPaymentId = result.ProviderPaymentId ?? payment.ProviderPaymentId;
        payment.ProviderTransactionId = result.ProviderTransactionId ?? payment.ProviderTransactionId;
        payment.ProviderConversationId = result.ProviderConversationId ?? payment.ProviderConversationId;
        payment.ProviderToken = token;

        await SaveProviderCardReferenceAsync(payment.UserId, payment.Provider, result.ProviderCardToken, result.ProviderCardUserKey, result.BinNumber, result.LastFourDigits, result.CardBrand, ct);
        if (payment.OrderId.HasValue)
        {
            var order = await db.Orders.FirstOrDefaultAsync(x => x.Id == payment.OrderId.Value, ct);
            if (order is not null)
            {
                order.Status = OrderStatus.Paid;
                order.UpdatedAt = DateTime.UtcNow;
            }
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task<SavedCard?> SaveProviderCardReferenceAsync(Guid userId, string provider, string? providerCardToken, string? providerCardUserKey, string? binNumber, string? lastFourDigits, string? cardBrand, CancellationToken ct)
    {
        if (!settings.AllowSavedCards || string.IsNullOrWhiteSpace(providerCardToken) || string.IsNullOrWhiteSpace(providerCardUserKey))
            return null;

        var savedCard = await db.SavedCards.FirstOrDefaultAsync(x => x.UserId == userId && x.Provider == provider && x.ProviderCardToken == providerCardToken, ct);
        if (savedCard is null)
        {
            var hasDefault = await db.SavedCards.AnyAsync(x => x.UserId == userId && x.IsDefault && x.IsActive, ct);
            savedCard = new SavedCard
            {
                UserId = userId,
                Provider = provider,
                ProviderCardToken = providerCardToken,
                ProviderCardUserKey = providerCardUserKey,
                BinNumber = binNumber,
                LastFourDigits = lastFourDigits,
                CardBrand = cardBrand,
                IsDefault = !hasDefault
            };
            db.SavedCards.Add(savedCard);
            return savedCard;
        }

        savedCard.ProviderCardUserKey = providerCardUserKey;
        savedCard.BinNumber = binNumber ?? savedCard.BinNumber;
        savedCard.LastFourDigits = lastFourDigits ?? savedCard.LastFourDigits;
        savedCard.CardBrand = cardBrand ?? savedCard.CardBrand;
        savedCard.IsActive = true;
        savedCard.UpdatedAt = DateTime.UtcNow;
        return savedCard;
    }

    private async Task MarkPaymentFailedAsync(Payment payment, string failureReason, CancellationToken ct)
    {
        payment.Status = PaymentStatus.Failed;
        payment.FailureReason = failureReason;
        if (payment.OrderId.HasValue)
        {
            var order = await db.Orders.FirstOrDefaultAsync(x => x.Id == payment.OrderId.Value, ct);
            if (order is not null)
            {
                order.Status = OrderStatus.PendingPayment;
                order.UpdatedAt = DateTime.UtcNow;
            }
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task MarkPaymentFailedAsync(Payment payment, Subscription subscription, string failureReason, CancellationToken ct)
    {
        payment.Status = PaymentStatus.Failed;
        payment.FailureReason = failureReason;
        subscription.Status = subscription.Status == SubscriptionStatus.Active ? SubscriptionStatus.PastDue : SubscriptionStatus.Pending;
        subscription.FailedPaymentAttempts++;
        subscription.RetryCount++;
        subscription.LastPaymentFailureReason = failureReason;
        if (subscription.RetryCount >= settings.MaxRetryCount)
            subscription.Status = SubscriptionStatus.Suspended;
        await db.SaveChangesAsync(ct);
    }

    private static Order CreateOrder(Subscription subscription, Payment payment, decimal subtotal, decimal discountAmount, string? discountCode, string orderNumber)
    {
        var order = new Order
        {
            UserId = subscription.UserId,
            SubscriptionId = subscription.Id,
            PaymentId = payment.Id,
            AddressId = subscription.AddressId,
            Status = OrderStatus.Paid,
            OrderNumber = orderNumber,
            Subtotal = subtotal,
            DiscountAmount = discountAmount,
            Total = subtotal - discountAmount,
            DiscountCodeText = discountCode
        };
        foreach (var item in subscription.Items.Where(x => x.Product is not null))
            order.Items.Add(new OrderItem { ProductId = item.ProductId, ProductName = item.Product!.Name, UnitPrice = item.Product.Price, Quantity = item.Quantity });
        return order;
    }

    private async Task<string> GenerateUniqueOrderNumberAsync(CancellationToken ct)
    {
        string orderNumber;
        do
        {
            orderNumber = GenerateOrderNumber();
        } while (await db.Orders.AnyAsync(x => x.OrderNumber == orderNumber, ct));

        return orderNumber;
    }

    private static string GenerateOrderNumber()
    {
        Span<byte> randomBytes = stackalloc byte[11];
        RandomNumberGenerator.Fill(randomBytes);
        var randomPart = new string(randomBytes.ToArray().Select(x => (char)('0' + x % 10)).ToArray());
        return $"#{randomPart}";
    }

    private static Guid ProductIdFromCartItem(string productId)
    {
        if (Guid.TryParse(productId, out var parsed)) return parsed;
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(productId));
        return new Guid(bytes[..16]);
    }

    public static DateTime AddMonth(DateTime date, int renewalDay)
    {
        var next = date.AddMonths(1);
        var day = Math.Min(renewalDay, DateTime.DaysInMonth(next.Year, next.Month));
        return new DateTime(next.Year, next.Month, day, date.Hour, date.Minute, date.Second, DateTimeKind.Utc);
    }
}
