using System.Security.Claims;

public static class OrderEndpoints
{
    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/orders", async (ClaimsPrincipal user, int? page, int? pageSize, OrderService service) =>
            Results.Ok(await service.GetOrders(user.UserId(), page, pageSize)))
            .RequireAuthorization();

        var admin = app.MapGroup("/api/admin/orders")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        admin.MapGet("/", async (int? userId, int? page, int? pageSize, OrderService service) =>
            Results.Ok(await service.GetOrders(userId, page, pageSize)));

        admin.MapPost("/{id:int}/cancel", async (int id, OrderService service) =>
            (await service.CancelOrder(id)).ToEmptyResponse());

        return app;
    }
}
