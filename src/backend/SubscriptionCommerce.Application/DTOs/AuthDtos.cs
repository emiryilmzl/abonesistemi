namespace SubscriptionCommerce.Application.DTOs;

public record RegisterRequest(string FullName, string Email, string Password, string? PhoneNumber);
public record CompleteRegistrationRequest(string Email, string Code);
public record LoginRequest(string Email, string Password);
public record RefreshTokenRequest(string RefreshToken);
public record VerifyEmailRequest(string Token);
public record VerifyPhoneRequest(string Code);
public record AuthResponse(string AccessToken, string RefreshToken, DateTime ExpiresAt, UserDto User);
public record UserDto(Guid Id, string FullName, string Email, string? PhoneNumber, bool EmailConfirmed, bool PhoneConfirmed, IReadOnlyList<string> Roles);
