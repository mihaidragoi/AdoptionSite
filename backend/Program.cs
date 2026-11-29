using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var frontendUrl = builder.Configuration["App:FrontendUrl"] ?? "http://localhost:5173";
var crossSite = builder.Configuration.GetValue<bool>("App:CrossSite");
var frontendOrigin = new Uri(frontendUrl).GetLeftPart(UriPartial.Authority);

builder.Services.Configure<ForwardedHeadersOptions>(o =>
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

builder.Services.AddCors(o => o.AddDefaultPolicy(policy => policy
    .WithOrigins(frontendOrigin)
    .AllowCredentials()
    .AllowAnyHeader()
    .WithMethods("GET", "POST", "PUT", "DELETE")));

builder.Services.AddCookieAuthentication(builder.Environment, crossSite);
builder.Services.AddAuthorization();
builder.Services.AddAntiforgery(o =>
{
    o.HeaderName = "X-CSRF-TOKEN";
    if (crossSite)
    {
        o.Cookie.SameSite = SameSiteMode.None;
        o.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    }
});
builder.Services.AddIpRateLimiting();

builder.Services.AddDbContext<Db>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();
builder.Services.AddScoped<UserPetLinkService<CartItem>, CartService>();
builder.Services.AddScoped<UserPetLinkService<Favourite>, FavouriteService>();
builder.Services.AddScoped<PetService>();
builder.Services.AddScoped<AdminPetService>();
builder.Services.AddSingleton<PetMediaStorageService>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddScoped<AppointmentService>();
builder.Services.AddHttpClient<TurnstileService>(c => c.Timeout = TimeSpan.FromSeconds(10));
builder.Services.AddHttpClient<PaymentService>(c => c.Timeout = TimeSpan.FromSeconds(30));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Db>();
    await db.Database.MigrateAsync();
}

app.UseForwardedHeaders();
app.UseMiddleware<SecurityHeadersMiddleware>();
if (!app.Environment.IsDevelopment())
    app.UseHsts();

app.UseCors();
app.UseAuthentication();
app.UseMiddleware<ActivityLogMiddleware>();
app.UseRateLimiter();
app.UseAuthorization();
app.UseMiddleware<CsrfMiddleware>();

app.MapAuthEndpoints();
app.MapUserEndpoints();
app.MapPetLinkEndpoints<CartItem>("/api/cart");
app.MapPetLinkEndpoints<Favourite>("/api/favourites");
app.MapPetEndpoints();
app.MapAdminPetsEndpoints();
app.MapPaymentEndpoints();
app.MapOrderEndpoints();

app.Run();
