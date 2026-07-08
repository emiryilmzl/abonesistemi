using System.IdentityModel.Tokens.Jwt;
using System.Net.Mail;
using System.Net.Sockets;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using DnsClient;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Infrastructure.Services;

public class AuthService(UserManager<AppUser> userManager, ApplicationDbContext db, IConfiguration configuration, IVerificationSender verificationSender) : IAuthService
{
    private const string PasswordRulesMessage = "Şifreniz en az bir büyük harf bir küçük harf bir sayı ve bir karakter içermelidir ve minimum 8 haneli olmalıdır.";

    public async Task<ApiResponse<object>> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var normalizedEmail = userManager.NormalizeEmail(request.Email);
        var emailValidation = await ValidateEmailDeliverabilityAsync(request.Email, ct);
        if (!emailValidation.IsValid)
            return ApiResponse<object>.Fail(emailValidation.Message);

        if (await userManager.FindByEmailAsync(request.Email) is not null)
            return ApiResponse<object>.Fail("This email is already registered.");

        var tempUser = new AppUser { FullName = request.FullName, Email = request.Email, UserName = request.Email, PhoneNumber = request.PhoneNumber };
        var passwordValidation = await ValidatePasswordAsync(tempUser, request.Password);
        if (!passwordValidation.Succeeded)
            return ApiResponse<object>.Fail(PasswordRulesMessage);

        var existingPending = await db.PendingRegistrations.FirstOrDefaultAsync(x => x.NormalizedEmail == normalizedEmail, ct);
        if (existingPending is not null)
            db.PendingRegistrations.Remove(existingPending);

        var code = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        var pending = new PendingRegistration
        {
            FullName = request.FullName,
            Email = request.Email,
            NormalizedEmail = normalizedEmail ?? request.Email.ToUpperInvariant(),
            PhoneNumber = request.PhoneNumber,
            PasswordHash = userManager.PasswordHasher.HashPassword(tempUser, request.Password),
            Code = code,
            ExpiresAt = DateTime.UtcNow.AddMinutes(configuration.GetValue("Registration:CodeExpiresMinutes", 10))
        };
        db.PendingRegistrations.Add(pending);
        await db.SaveChangesAsync(ct);
        await verificationSender.SendEmailVerificationAsync(request.Email, code, ct);

        return ApiResponse<object>.Ok(new { email = request.Email, codeSent = true, expiresAt = pending.ExpiresAt }, "Verification code sent.");
    }

    public async Task<ApiResponse<AuthResponse>> CompleteRegistrationAsync(CompleteRegistrationRequest request, CancellationToken ct)
    {
        var normalizedEmail = userManager.NormalizeEmail(request.Email) ?? request.Email.ToUpperInvariant();
        var pending = await db.PendingRegistrations.FirstOrDefaultAsync(x => x.NormalizedEmail == normalizedEmail && x.VerifiedAt == null, ct);
        if (pending is null) return ApiResponse<AuthResponse>.Fail("No pending registration was found for this email.");
        if (pending.ExpiresAt < DateTime.UtcNow) return ApiResponse<AuthResponse>.Fail("Verification code expired. Please register again.");
        if (pending.Attempts >= configuration.GetValue("Registration:MaxCodeAttempts", 5)) return ApiResponse<AuthResponse>.Fail("Too many verification attempts. Please register again.");

        var submittedCode = request.Code.Trim();
        if (pending.Code != submittedCode)
        {
            pending.Attempts++;
            await db.SaveChangesAsync(ct);
            return ApiResponse<AuthResponse>.Fail("Verification code is incorrect.");
        }

        if (await userManager.FindByEmailAsync(pending.Email) is not null)
            return ApiResponse<AuthResponse>.Fail("This email is already registered.");

        var user = new AppUser
        {
            FullName = pending.FullName,
            Email = pending.Email,
            UserName = pending.Email,
            PhoneNumber = pending.PhoneNumber,
            EmailConfirmed = true,
            PasswordHash = pending.PasswordHash
        };
        var result = await userManager.CreateAsync(user);
        if (!result.Succeeded)
            return ApiResponse<AuthResponse>.Fail("Registration failed.", result.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));

        await userManager.AddToRoleAsync(user, "Customer");
        pending.VerifiedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        return ApiResponse<AuthResponse>.Ok(await CreateAuthResponseAsync(user, ct), "Registration completed.");
    }

    public async Task<ApiResponse<AuthResponse>> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null || !await userManager.CheckPasswordAsync(user, request.Password))
            return ApiResponse<AuthResponse>.Fail("Invalid email or password.");
        return ApiResponse<AuthResponse>.Ok(await CreateAuthResponseAsync(user, ct));
    }

    public async Task<ApiResponse<AuthResponse>> RefreshAsync(RefreshTokenRequest request, CancellationToken ct)
    {
        var refresh = await db.Set<RefreshToken>().Include(x => x.User).FirstOrDefaultAsync(x => x.Token == request.RefreshToken, ct);
        if (refresh is null || !refresh.IsActive || refresh.User is null)
            return ApiResponse<AuthResponse>.Fail("Invalid refresh token.");
        refresh.RevokedAt = DateTime.UtcNow;
        return ApiResponse<AuthResponse>.Ok(await CreateAuthResponseAsync(refresh.User, ct));
    }

    public async Task<ApiResponse<object>> VerifyEmailAsync(VerifyEmailRequest request, CancellationToken ct)
    {
        var token = await db.EmailVerificationTokens.Include(x => x.User).FirstOrDefaultAsync(x => x.Token == request.Token && x.VerifiedAt == null, ct);
        if (token is null || token.ExpiresAt < DateTime.UtcNow || token.User is null) return ApiResponse<object>.Fail("Invalid verification token.");
        token.VerifiedAt = DateTime.UtcNow;
        token.User.EmailConfirmed = true;
        await db.SaveChangesAsync(ct);
        return ApiResponse<object>.Ok(new { verified = true });
    }

    public async Task<ApiResponse<object>> VerifyPhoneAsync(Guid userId, VerifyPhoneRequest request, CancellationToken ct)
    {
        var code = await db.PhoneVerificationCodes.Include(x => x.User).FirstOrDefaultAsync(x => x.UserId == userId && x.Code == request.Code && x.VerifiedAt == null, ct);
        if (code is null || code.ExpiresAt < DateTime.UtcNow || code.User is null) return ApiResponse<object>.Fail("Invalid verification code.");
        code.VerifiedAt = DateTime.UtcNow;
        code.User.IsPhoneVerified = true;
        code.User.PhoneNumberConfirmed = true;
        await db.SaveChangesAsync(ct);
        return ApiResponse<object>.Ok(new { verified = true });
    }

    public async Task<ApiResponse<object>> LogoutAsync(Guid userId, CancellationToken ct)
    {
        var tokens = await db.Set<RefreshToken>().Where(x => x.UserId == userId && x.RevokedAt == null).ToListAsync(ct);
        tokens.ForEach(x => x.RevokedAt = DateTime.UtcNow);
        await db.SaveChangesAsync(ct);
        return ApiResponse<object>.Ok(new { loggedOut = true });
    }

    private async Task<AuthResponse> CreateAuthResponseAsync(AppUser user, CancellationToken ct)
    {
        var roles = await userManager.GetRolesAsync(user);
        var expires = DateTime.UtcNow.AddMinutes(configuration.GetValue("Jwt:AccessTokenMinutes", 60));
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName)
        };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Secret"]!));
        var jwt = new JwtSecurityToken(configuration["Jwt:Issuer"], configuration["Jwt:Audience"], claims, expires: expires, signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        var refresh = new RefreshToken { UserId = user.Id, Token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48)), ExpiresAt = DateTime.UtcNow.AddDays(30) };
        db.Set<RefreshToken>().Add(refresh);
        await db.SaveChangesAsync(ct);
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(jwt), refresh.Token, expires, new UserDto(user.Id, user.FullName, user.Email ?? string.Empty, user.PhoneNumber, user.EmailConfirmed, user.PhoneNumberConfirmed || user.IsPhoneVerified, roles.ToList()));
    }

    private async Task<IdentityResult> ValidatePasswordAsync(AppUser user, string password)
    {
        foreach (var validator in userManager.PasswordValidators)
        {
            var result = await validator.ValidateAsync(userManager, user, password);
            if (!result.Succeeded) return result;
        }
        return IdentityResult.Success;
    }

    private async Task<(bool IsValid, string Message)> ValidateEmailDeliverabilityAsync(string email, CancellationToken ct)
    {
        if (!MailAddress.TryCreate(email, out var address) || !string.Equals(address.Address, email, StringComparison.OrdinalIgnoreCase))
            return (false, "Gecerli bir e-posta adresi girin.");

        var domain = address.Host;
        if (!domain.Contains('.') || domain.EndsWith(".test", StringComparison.OrdinalIgnoreCase) || domain.EndsWith(".invalid", StringComparison.OrdinalIgnoreCase) || domain.Equals("example.com", StringComparison.OrdinalIgnoreCase))
            return (false, "Bu e-posta domaini gercek e-posta alamiyor.");

        if (IsDisposableDomain(domain))
            return (false, "Gecici e-posta adresleri ile kayit olunamaz.");

        var allowedDomains = GetAllowedEmailDomains();
        if (allowedDomains.Count > 0 && !allowedDomains.Contains(domain))
            return (false, "Desteklenmeyen e-posta saglayicisi. Lutfen Gmail, Outlook, Hotmail, Yahoo, iCloud, Yandex, Proton veya desteklenen baska bir e-posta saglayicisi kullanin.");

        if (!configuration.GetValue("Registration:RequireEmailMxLookup", true))
            return (true, string.Empty);

        try
        {
            var lookup = new LookupClient();
            var mx = await lookup.QueryAsync(domain, QueryType.MX, cancellationToken: ct);
            var mxRecords = mx.Answers.MxRecords().OrderBy(x => x.Preference).ToList();
            if (mxRecords.Count > 0)
            {
                if (!configuration.GetValue("Registration:RequireSmtpMailboxProbe", false))
                    return (true, string.Empty);

                var probe = await ProbeMailboxAsync(email, mxRecords.Select(x => x.Exchange.Value.TrimEnd('.')).ToList(), ct);
                return probe switch
                {
                    MailboxProbeResult.Accepted => (true, string.Empty),
                    MailboxProbeResult.Rejected => (false, "Bu e-posta adresi bulunamadi veya posta alamiyor."),
                    _ => configuration.GetValue("Registration:RejectWhenMailboxProbeInconclusive", false)
                        ? (false, "Bu e-posta adresi dogrulanamadi. Lutfen baska bir e-posta adresi kullanin.")
                        : (true, string.Empty)
                };
            }

            var a = await lookup.QueryAsync(domain, QueryType.A, cancellationToken: ct);
            return a.Answers.ARecords().Any()
                ? (true, string.Empty)
                : (false, "Bu e-posta domaini e-posta alamiyor.");
        }
        catch
        {
            return (false, "Bu e-posta adresi dogrulanamadi. Lutfen baska bir e-posta adresi kullanin.");
        }
    }

    private async Task<MailboxProbeResult> ProbeMailboxAsync(string email, IReadOnlyList<string> mxHosts, CancellationToken ct)
    {
        foreach (var host in mxHosts.Take(configuration.GetValue("Registration:MaxMxProbeHosts", 2)))
        {
            try
            {
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeout.CancelAfter(TimeSpan.FromSeconds(configuration.GetValue("Registration:SmtpProbeTimeoutSeconds", 6)));
                using var client = new TcpClient();
                await client.ConnectAsync(host, 25, timeout.Token);
                await using var stream = client.GetStream();
                using var reader = new StreamReader(stream, Encoding.ASCII, leaveOpen: true);
                await using var writer = new StreamWriter(stream, Encoding.ASCII, leaveOpen: true) { NewLine = "\r\n", AutoFlush = true };

                var greeting = await ReadSmtpResponseAsync(reader, timeout.Token);
                if (!greeting.StartsWith('2')) continue;

                await writer.WriteLineAsync($"EHLO {configuration["Registration:SmtpProbeHeloDomain"] ?? "localhost"}");
                await ReadSmtpResponseAsync(reader, timeout.Token);
                await writer.WriteLineAsync($"MAIL FROM:<{configuration["Registration:SmtpProbeFrom"] ?? "verify@example.com"}>");
                var mailFrom = await ReadSmtpResponseAsync(reader, timeout.Token);
                if (!mailFrom.StartsWith('2')) continue;
                await writer.WriteLineAsync($"RCPT TO:<{email}>");
                var rcpt = await ReadSmtpResponseAsync(reader, timeout.Token);
                await writer.WriteLineAsync("QUIT");

                if (rcpt.StartsWith("250") || rcpt.StartsWith("251")) return MailboxProbeResult.Accepted;
                if (rcpt.StartsWith("550") || rcpt.StartsWith("551") || rcpt.StartsWith("553") || rcpt.StartsWith("554")) return MailboxProbeResult.Rejected;
            }
            catch
            {
                // Try the next MX host. Some providers block probes or greylist unknown clients.
            }
        }

        return MailboxProbeResult.Inconclusive;
    }

    private static async Task<string> ReadSmtpResponseAsync(StreamReader reader, CancellationToken ct)
    {
        var lines = new List<string>();
        while (await reader.ReadLineAsync(ct) is { } line)
        {
            lines.Add(line);
            if (line.Length < 4 || line[3] != '-') break;
        }
        return string.Join('\n', lines);
    }

    private static bool IsDisposableDomain(string domain)
    {
        var blocked = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "mailinator.com", "10minutemail.com", "guerrillamail.com", "tempmail.com", "temp-mail.org",
            "yopmail.com", "sharklasers.com", "trashmail.com", "fakeinbox.com", "getnada.com"
        };
        return blocked.Contains(domain);
    }

    private HashSet<string> GetAllowedEmailDomains()
    {
        var configured = configuration.GetSection("Registration:AllowedEmailDomains").Get<string[]>();
        var domains = configured is { Length: > 0 }
            ? configured
            : new[]
            {
                "gmail.com", "googlemail.com",
                "outlook.com", "hotmail.com", "live.com", "msn.com",
                "yahoo.com", "yahoo.com.tr",
                "icloud.com", "me.com", "mac.com",
                "yandex.com", "yandex.com.tr",
                "proton.me", "protonmail.com",
                "aol.com", "zoho.com"
            };

        return domains
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
    }

    private enum MailboxProbeResult
    {
        Accepted,
        Rejected,
        Inconclusive
    }
}
