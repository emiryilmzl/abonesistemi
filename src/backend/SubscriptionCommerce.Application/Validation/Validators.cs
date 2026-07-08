using FluentValidation;
using SubscriptionCommerce.Application.DTOs;

namespace SubscriptionCommerce.Application.Validation;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    private const string PasswordRulesMessage = "Şifreniz en az bir büyük harf bir küçük harf bir sayı ve bir karakter içermelidir ve minimum 8 haneli olmalıdır.";

    public RegisterRequestValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(160);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password)
            .Cascade(CascadeMode.Stop)
            .MinimumLength(8).WithMessage(PasswordRulesMessage)
            .Matches("[A-Z]").WithMessage(PasswordRulesMessage)
            .Matches("[a-z]").WithMessage(PasswordRulesMessage)
            .Matches("[0-9]").WithMessage(PasswordRulesMessage)
            .Matches("[^a-zA-Z0-9]").WithMessage(PasswordRulesMessage);
    }
}

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public class ProductUpsertRequestValidator : AbstractValidator<ProductUpsertRequest>
{
    public ProductUpsertRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(180);
        RuleFor(x => x.Description).NotEmpty();
        RuleFor(x => x.Price).GreaterThanOrEqualTo(0);
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
    }
}

public class SubscriptionPlanUpsertRequestValidator : AbstractValidator<SubscriptionPlanUpsertRequest>
{
    public SubscriptionPlanUpsertRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(160);
        RuleFor(x => x.MonthlyPrice).GreaterThan(0);
        RuleFor(x => x.YearlyPrice).GreaterThan(0);
        RuleFor(x => x.MinimumProductCount).GreaterThanOrEqualTo(1);
    }
}

public class StartSubscriptionRequestValidator : AbstractValidator<StartSubscriptionRequest>
{
    public StartSubscriptionRequestValidator()
    {
        RuleFor(x => x.PlanId).NotEmpty();
        RuleFor(x => x.AddressId).NotEmpty();
        RuleFor(x => x.Items).NotEmpty();
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(x => x.ProductId).NotEmpty();
            item.RuleFor(x => x.Quantity).GreaterThan(0);
        });
    }
}
