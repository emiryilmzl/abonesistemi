using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SubscriptionCommerce.Application.Common;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Application.Interfaces;

namespace SubscriptionCommerce.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService authService) : AppControllerBase
{
    [HttpPost("register")] public async Task<ActionResult<ApiResponse<object>>> Register(RegisterRequest request, CancellationToken ct) => FromResponse(await authService.RegisterAsync(request, ct));
    [HttpPost("complete-registration")] public async Task<ActionResult<ApiResponse<AuthResponse>>> CompleteRegistration(CompleteRegistrationRequest request, CancellationToken ct) => FromResponse(await authService.CompleteRegistrationAsync(request, ct));
    [HttpPost("login")] public async Task<ActionResult<ApiResponse<AuthResponse>>> Login(LoginRequest request, CancellationToken ct) => FromResponse(await authService.LoginAsync(request, ct));
    [HttpPost("refresh-token")] public async Task<ActionResult<ApiResponse<AuthResponse>>> Refresh(RefreshTokenRequest request, CancellationToken ct) => FromResponse(await authService.RefreshAsync(request, ct));
    [HttpPost("verify-email")] public async Task<ActionResult<ApiResponse<object>>> VerifyEmail(VerifyEmailRequest request, CancellationToken ct) => FromResponse(await authService.VerifyEmailAsync(request, ct));
    [JwtAuthorize, HttpPost("verify-phone")] public async Task<ActionResult<ApiResponse<object>>> VerifyPhone(VerifyPhoneRequest request, CancellationToken ct) => FromResponse(await authService.VerifyPhoneAsync(UserId, request, ct));
    [JwtAuthorize, HttpPost("logout")] public async Task<ActionResult<ApiResponse<object>>> Logout(CancellationToken ct) => FromResponse(await authService.LogoutAsync(UserId, ct));
}
