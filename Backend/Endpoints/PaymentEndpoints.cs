using System.Globalization;
using System.Security.Claims;

public static class PaymentEndpoints
{
    public static IEndpointRouteBuilder MapPaymentEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/payments").RequireAuthorization();

        group.MapPost("/checkout", async (ClaimsPrincipal user, CheckoutDto dto, PaymentService service) =>
        {
            var result = await service.CreateCheckoutSession(user.UserId(), dto);
            return result.Ok
                ? Results.Ok(new CheckoutResponseDto(result.Value!))
                : Results.BadRequest(result.Error);
        });

        group.MapPost("/confirm", async (ClaimsPrincipal user, ConfirmPaymentDto dto, PaymentService service) =>
            (await service.ConfirmPayment(user.UserId(), dto.SessionId)).ToEmptyResponse());

        app.MapGet("/api/appointments", async (string? date, AppointmentService service) =>
        {
            if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
                return Results.BadRequest("BadAppointmentDate");

            var result = await service.GetDay(day);
            return result is null ? Results.BadRequest("BadAppointmentDate") : Results.Ok(result);
        }).RequireAuthorization();

        return app;
    }
}
