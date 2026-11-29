using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

public static class CookieAuthentication
{
    public static IServiceCollection AddCookieAuthentication(
        this IServiceCollection services,
        IWebHostEnvironment environment,
        bool crossSite)
    {
        services.AddAuthentication(AuthCookie.Scheme).AddCookie(AuthCookie.Scheme, o =>
        {
            o.Cookie.Name = "auth";
            o.Cookie.HttpOnly = true;
            o.Cookie.SameSite = crossSite ? SameSiteMode.None : SameSiteMode.Strict;
            o.Cookie.SecurePolicy = crossSite || !environment.IsDevelopment()
                ? CookieSecurePolicy.Always
                : CookieSecurePolicy.SameAsRequest;
            o.ExpireTimeSpan = TimeSpan.FromDays(7);
            o.SlidingExpiration = true;

            o.Events.OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            };

            o.Events.OnRedirectToAccessDenied = context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            };

            o.Events.OnValidatePrincipal = async context =>
            {
                var principal = context.Principal;
                var userIdClaim = principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var roleClaim = principal?.FindFirst(ClaimTypes.Role)?.Value;
                var stampClaim = principal?.FindFirst(AuthCookie.StampClaim)?.Value;

                var isValid = int.TryParse(userIdClaim, out var userId)
                    && await IsSessionValid(context.HttpContext, userId, roleClaim, stampClaim);

                if (isValid)
                    return;

                context.RejectPrincipal();
                await AuthCookie.SignOut(context.HttpContext);
            };
        });

        return services;
    }

    private static async Task<bool> IsSessionValid(HttpContext http, int userId, string? roleClaim, string? stampClaim)
    {
        var db = http.RequestServices.GetRequiredService<Db>();
        var user = await db.Users
            .Where(u => u.Id == userId)
            .Select(u => new { u.Role, u.PasswordHash })
            .FirstOrDefaultAsync();

        return user is not null
            && user.Role.ToString() == roleClaim
            && AuthCookie.Stamp(user.PasswordHash) == stampClaim;
    }
}
