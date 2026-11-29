using System.Security.Claims;

public static class PaymentEndpoints
{
    public static IEndpointRouteBuilder MapPaymentEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/payments").RequireAuthorization();

        group.MapPost("/checkout", async (ClaimsPrincipal p, PaymentService paymentService) =>
        {
            var userId = int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var result = await paymentService.CreateCheckoutSession(userId);
            return result.Ok
                ? Results.Ok(new CheckoutResponseDto(result.Value!))
                : Results.BadRequest(result.Error);
        });

        group.MapPost("/confirm", async (ClaimsPrincipal p, ConfirmPaymentDto dto, PaymentService paymentService) =>
        {
            var userId = int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var result = await paymentService.ConfirmPayment(userId, dto.SessionId);
            return result.Ok
                ? Results.Ok()
                : Results.BadRequest(result.Error);
        });

        return app;
    }
}
