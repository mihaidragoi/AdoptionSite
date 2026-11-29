using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddAuthentication("Cookies")
    .AddCookie("Cookies", o =>
    {
        o.Cookie.Name = "auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;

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
            var userIdClaim = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var roleClaim = context.Principal?.FindFirst(ClaimTypes.Role)?.Value;

            if (!int.TryParse(userIdClaim, out var userId))
            {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync("Cookies");
                return;
            }

            var db = context.HttpContext.RequestServices.GetRequiredService<Db>();
            var currentRole = await db.Users
                .Where(u => u.Id == userId)
                .Select(u => u.Role)
                .FirstOrDefaultAsync();

            if (currentRole.ToString() != roleClaim)
            {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync("Cookies");
            }
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddAntiforgery(o => o.HeaderName = "X-CSRF-TOKEN");
builder.Services.AddIpRateLimiting();
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = FileStorageService.MaxFileSize);

builder.Services.AddDbContext<Db>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();
builder.Services.AddScoped<CartService>();
builder.Services.AddScoped<FavouriteService>();
builder.Services.AddScoped<PetService>();
builder.Services.AddScoped<AdminPetService>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddSingleton<CaptchaService>();
builder.Services.AddHttpClient<PaymentService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Db>();
    await db.Database.MigrateAsync();
}

app.UseMiddleware<SecurityHeadersMiddleware>();
if (!app.Environment.IsDevelopment())
    app.UseHsts();

app.UseAuthentication();
app.UseMiddleware<ActivityLogMiddleware>();
app.UseRateLimiter();
app.UseAuthorization();
app.UseMiddleware<CsrfMiddleware>();

app.MapAuthEndpoints();
app.MapUserEndpoints();
app.MapCartEndpoints();
app.MapFavouriteEndpoints();
app.MapPetEndpoints();
app.MapAdminPetsEndpoints();
app.MapPaymentEndpoints();
app.MapOrderEndpoints();

app.Run();
