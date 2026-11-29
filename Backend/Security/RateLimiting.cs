using System.Threading.RateLimiting;

public static class RateLimiting
{
    public const int MaxRequestsPerMinute = 100;

    // Fiecare adresa IP are voie la maxim 100 de cereri intr-o fereastra de 1 minut.
    // Cererile suplimentare primesc 429 Too Many Requests.
    public static IServiceCollection AddIpRateLimiting(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = MaxRequestsPerMinute,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));
        });
}
