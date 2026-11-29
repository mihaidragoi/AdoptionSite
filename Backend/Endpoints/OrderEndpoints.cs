using System.Security.Claims;

public static class OrderEndpoints
{
    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/orders", async (ClaimsPrincipal p, OrderService orderService) =>
        {
            var userId = int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var orders = await orderService.GetUserOrders(userId);
            return Results.Ok(orders);
        }).RequireAuthorization();

        app.MapGet("/api/admin/orders", async (OrderService orderService) =>
        {
            var orders = await orderService.GetAllOrders();
            return Results.Ok(orders);
        }).RequireAuthorization(policy => policy.RequireRole("Admin"));

        return app;
    }
}
