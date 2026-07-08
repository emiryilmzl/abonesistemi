using Hangfire;
using Hangfire.PostgreSql;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Application.Settings;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Infrastructure.Payments;
using SubscriptionCommerce.Infrastructure.Persistence;
using SubscriptionCommerce.Infrastructure.Services;

namespace SubscriptionCommerce.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")!;
        services.AddDbContext<ApplicationDbContext>(options => options.UseNpgsql(connectionString));
        services.AddScoped<IApplicationDbContext>(sp => sp.GetRequiredService<ApplicationDbContext>());

        services.AddIdentity<AppUser, IdentityRole<Guid>>(options =>
        {
            options.Password.RequiredLength = 8;
            options.Password.RequireNonAlphanumeric = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireDigit = true;
            options.User.RequireUniqueEmail = true;
            options.SignIn.RequireConfirmedEmail = configuration.GetValue("Auth:RequireVerifiedContactForPayment", false);
        }).AddEntityFrameworkStores<ApplicationDbContext>().AddDefaultTokenProviders();

        services.AddHangfire(config => config.UsePostgreSqlStorage(c => c.UseNpgsqlConnection(connectionString)));
        services.AddHangfireServer();

        services.Configure<PaymentSettings>(configuration.GetSection("PaymentSettings"));
        services.PostConfigure<PaymentSettings>(ApplyIyzicoEnvironmentOverrides);
        services.AddHttpClient<IyzicoPaymentProvider>();
        services.AddScoped<MockPaymentProvider>();
        services.AddScoped<IPaymentProvider>(sp =>
        {
            var settings = configuration.GetSection("PaymentSettings").Get<PaymentSettings>() ?? new PaymentSettings();
            ApplyIyzicoEnvironmentOverrides(settings);
            return string.Equals(settings.Provider, "Iyzico", StringComparison.OrdinalIgnoreCase)
                ? sp.GetRequiredService<IyzicoPaymentProvider>()
                : sp.GetRequiredService<MockPaymentProvider>();
        });
        services.AddScoped<MockVerificationSender>();
        services.AddScoped<SmtpVerificationSender>();
        services.AddScoped<IVerificationSender>(sp =>
            string.IsNullOrWhiteSpace(configuration["Smtp:Host"])
                ? sp.GetRequiredService<MockVerificationSender>()
                : sp.GetRequiredService<SmtpVerificationSender>());
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICatalogService, CatalogService>();
        services.AddScoped<IDiscountService, DiscountService>();
        services.AddScoped<ISubscriptionService, SubscriptionService>();
        services.AddScoped<IPaymentService, PaymentService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<ISubscriptionRenewalJob, SubscriptionRenewalJob>();
        services.AddScoped<AdminDashboardService>();

        return services;
    }

    private static void ApplyIyzicoEnvironmentOverrides(PaymentSettings settings)
    {
        settings.IyzicoApiKey = Environment.GetEnvironmentVariable("IYZICO_API_KEY") ?? settings.IyzicoApiKey;
        settings.IyzicoSecretKey = Environment.GetEnvironmentVariable("IYZICO_SECRET_KEY") ?? settings.IyzicoSecretKey;
        settings.IyzicoBaseUrl = Environment.GetEnvironmentVariable("IYZICO_BASE_URL") ?? settings.IyzicoBaseUrl;
        settings.CallbackUrl = Environment.GetEnvironmentVariable("IYZICO_CALLBACK_URL") ?? settings.CallbackUrl;
        settings.FrontendUrl = Environment.GetEnvironmentVariable("FRONTEND_URL") ?? settings.FrontendUrl;
        settings.Provider = Environment.GetEnvironmentVariable("PAYMENT_PROVIDER") ?? settings.Provider;
    }
}
