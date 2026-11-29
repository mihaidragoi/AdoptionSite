using System.Threading.RateLimiting;

public static class RateLimiting
{
    public const int MaxRequestsPerMinute = 100;
    public const int MaxAuthAttemptsPerMinute = 10;
    public const string AuthPolicy = "auth";

    public static IServiceCollection AddIpRateLimiting(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: ClientIp(context),
                    factory: _ => Window(MaxRequestsPerMinute)));

            options.AddPolicy(AuthPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: ClientIp(context),
                    factory: _ => Window(MaxAuthAttemptsPerMinute)));
        });

    private static string ClientIp(HttpContext context) =>
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    private static FixedWindowRateLimiterOptions Window(int permits) => new()
    {
        PermitLimit = permits,
        Window = TimeSpan.FromMinutes(1),
        QueueLimit = 0
    };
}
