using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth");

        group.MapPost("/register", async (RegisterDto dto, AuthService auth, TurnstileService turnstile, HttpContext ctx) =>
        {
            if (!await turnstile.Verify(dto.TurnstileToken, ctx.Connection.RemoteIpAddress?.ToString()))
                return Results.BadRequest("CaptchaFailed");

            var result = await auth.RegisterUser(dto);
            return result.Ok
                ? Results.Created($"/api/auth/{result.Value!.Id}", result.Value)
                : Results.BadRequest(result.Error);
        }).RequireRateLimiting(RateLimiting.AuthPolicy);

        group.MapPost("/login", async (LoginDto dto, AuthService auth, TurnstileService turnstile, HttpContext ctx) =>
        {
            if (!await turnstile.Verify(dto.TurnstileToken, ctx.Connection.RemoteIpAddress?.ToString()))
                return Results.BadRequest("CaptchaFailed");

            var result = await auth.LoginUser(dto);
            if (!result.Ok)
                return Results.BadRequest(result.Error);

            await AuthCookie.SignIn(ctx, result.Value!);
            return Results.Ok(UserDto.From(result.Value!));
        }).RequireRateLimiting(RateLimiting.AuthPolicy);

        group.MapGet("/me", async (ClaimsPrincipal principal, Db db) =>
        {
            var user = await db.Users.FindAsync(principal.UserId());
            return user is null ? Results.Unauthorized() : Results.Ok(UserDto.From(user));
        }).RequireAuthorization();

        group.MapPost("/logout", async (HttpContext ctx) =>
        {
            await AuthCookie.SignOut(ctx);
            return Results.Ok();
        });

        app.MapGet("/api/antiforgery/token", (IAntiforgery antiforgery, HttpContext ctx) =>
            Results.Ok(new { token = antiforgery.GetAndStoreTokens(ctx).RequestToken }));

        return app;
    }
}
