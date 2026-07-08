using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Configuration;
using SubscriptionCommerce.Application.Interfaces;
using System.Net;
using System.Net.Mail;

namespace SubscriptionCommerce.Infrastructure.Services;

public class MockVerificationSender(ILogger<MockVerificationSender> logger) : IVerificationSender
{
    public Task SendEmailVerificationAsync(string email, string token, CancellationToken ct)
    {
        logger.LogInformation("Mock email verification for {Email}: {Token}", email, token);
        return Task.CompletedTask;
    }

    public Task SendPhoneVerificationAsync(string phoneNumber, string code, CancellationToken ct)
    {
        logger.LogInformation("Mock phone verification for {PhoneNumber}: {Code}", phoneNumber, code);
        return Task.CompletedTask;
    }
}

public class SmtpVerificationSender(IConfiguration configuration, ILogger<SmtpVerificationSender> logger) : IVerificationSender
{
    public async Task SendEmailVerificationAsync(string email, string token, CancellationToken ct)
    {
        using var message = new MailMessage
        {
            From = new MailAddress(configuration["Smtp:FromEmail"] ?? "no-reply@subscription.local", configuration["Smtp:FromName"] ?? "SubscriptionCommerce"),
            Subject = "Verification code",
            Body = $"Your verification code is: {token}",
            IsBodyHtml = false
        };
        message.To.Add(email);

        using var client = new SmtpClient(configuration["Smtp:Host"], configuration.GetValue("Smtp:Port", 587))
        {
            EnableSsl = configuration.GetValue("Smtp:EnableSsl", true)
        };

        var username = configuration["Smtp:Username"];
        var password = configuration["Smtp:Password"];
        if (!string.IsNullOrWhiteSpace(username))
            client.Credentials = new NetworkCredential(username, password);

        await client.SendMailAsync(message, ct);
        logger.LogInformation("Verification email sent to {Email}", email);
    }

    public Task SendPhoneVerificationAsync(string phoneNumber, string code, CancellationToken ct)
    {
        logger.LogInformation("SMS verification is not configured. Phone: {PhoneNumber}, Code: {Code}", phoneNumber, code);
        return Task.CompletedTask;
    }
}
