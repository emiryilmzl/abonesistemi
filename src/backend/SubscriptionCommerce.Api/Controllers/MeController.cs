using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SubscriptionCommerce.Application.DTOs;
using SubscriptionCommerce.Domain.Entities;
using SubscriptionCommerce.Infrastructure.Persistence;

namespace SubscriptionCommerce.Api.Controllers;

public record UpdateProfileRequest(string FullName, string? PhoneNumber);

[ApiController]
[JwtAuthorize(Roles = "Customer,Admin")]
[Route("api/me")]
public class MeController(UserManager<AppUser> userManager, ApplicationDbContext db) : AppControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<UserDto>> Profile()
    {
        var user = await userManager.FindByIdAsync(UserId.ToString());
        if (user is null) return NotFound();
        var roles = await userManager.GetRolesAsync(user);
        return new UserDto(user.Id, user.FullName, user.Email ?? string.Empty, user.PhoneNumber, user.EmailConfirmed, user.PhoneNumberConfirmed || user.IsPhoneVerified, roles.ToList());
    }

    [HttpPut("profile")]
    public async Task<ActionResult<UserDto>> UpdateProfile(UpdateProfileRequest request)
    {
        var user = await userManager.FindByIdAsync(UserId.ToString());
        if (user is null) return NotFound();
        user.FullName = request.FullName;
        user.PhoneNumber = request.PhoneNumber;
        await userManager.UpdateAsync(user);
        var roles = await userManager.GetRolesAsync(user);
        return new UserDto(user.Id, user.FullName, user.Email ?? string.Empty, user.PhoneNumber, user.EmailConfirmed, user.PhoneNumberConfirmed || user.IsPhoneVerified, roles.ToList());
    }

    [HttpGet("addresses")]
    public async Task<IReadOnlyList<AddressDto>> Addresses(CancellationToken ct) =>
        await db.Addresses.Where(x => x.UserId == UserId).OrderByDescending(x => x.IsDefault).Select(x => new AddressDto(x.Id, x.Title, x.ContactName, x.Line1, x.Line2, x.District, x.City, x.Country, x.PostalCode, x.PhoneNumber, x.IsDefault)).ToListAsync(ct);

    [HttpPost("addresses")]
    public async Task<AddressDto> CreateAddress(AddressUpsertRequest request, CancellationToken ct)
    {
        if (request.IsDefault) await db.Addresses.Where(x => x.UserId == UserId).ExecuteUpdateAsync(x => x.SetProperty(a => a.IsDefault, false), ct);
        var entity = new Address { UserId = UserId, Title = request.Title, ContactName = request.ContactName, Line1 = request.Line1, Line2 = request.Line2, District = request.District, City = request.City, Country = request.Country, PostalCode = request.PostalCode, PhoneNumber = request.PhoneNumber, IsDefault = request.IsDefault };
        db.Addresses.Add(entity);
        await db.SaveChangesAsync(ct);
        return new AddressDto(entity.Id, entity.Title, entity.ContactName, entity.Line1, entity.Line2, entity.District, entity.City, entity.Country, entity.PostalCode, entity.PhoneNumber, entity.IsDefault);
    }

    [HttpPut("addresses/{id:guid}")]
    public async Task<ActionResult<AddressDto>> UpdateAddress(Guid id, AddressUpsertRequest request, CancellationToken ct)
    {
        var entity = await db.Addresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == UserId, ct);
        if (entity is null) return NotFound();
        if (request.IsDefault) await db.Addresses.Where(x => x.UserId == UserId && x.Id != id).ExecuteUpdateAsync(x => x.SetProperty(a => a.IsDefault, false), ct);
        entity.Title = request.Title; entity.ContactName = request.ContactName; entity.Line1 = request.Line1; entity.Line2 = request.Line2; entity.District = request.District; entity.City = request.City; entity.Country = request.Country; entity.PostalCode = request.PostalCode; entity.PhoneNumber = request.PhoneNumber; entity.IsDefault = request.IsDefault; entity.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return new AddressDto(entity.Id, entity.Title, entity.ContactName, entity.Line1, entity.Line2, entity.District, entity.City, entity.Country, entity.PostalCode, entity.PhoneNumber, entity.IsDefault);
    }

    [HttpDelete("addresses/{id:guid}")]
    public async Task<IActionResult> DeleteAddress(Guid id, CancellationToken ct)
    {
        var entity = await db.Addresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == UserId, ct);
        if (entity is null) return NotFound();
        db.Addresses.Remove(entity);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
