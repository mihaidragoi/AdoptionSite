using System.Security.Claims;

// Jurnalizare: fiecare cerere facuta catre API este scrisa intr-un fisier de log
// (logs/activity-AAAA-LL-ZZ.log), cu data, utilizatorul, IP-ul, actiunea si codul HTTP.
public class ActivityLogMiddleware(RequestDelegate next, IWebHostEnvironment environment)
{
    private static readonly SemaphoreSlim FileLock = new(1, 1);

    private readonly string _folder = Path.Combine(environment.ContentRootPath, "logs");

    public async Task InvokeAsync(HttpContext context)
    {
        await next(context);

        if (!context.Request.Path.StartsWithSegments("/api"))
            return;

        var userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "guest";
        var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var now = DateTime.Now;

        var line = $"{now:yyyy-MM-dd HH:mm:ss} | user={userId} | ip={ip} | " +
                   $"{context.Request.Method} {context.Request.Path} | {context.Response.StatusCode}{Environment.NewLine}";

        var file = Path.Combine(_folder, $"activity-{now:yyyy-MM-dd}.log");

        await FileLock.WaitAsync();
        try
        {
            Directory.CreateDirectory(_folder);
            await File.AppendAllTextAsync(file, line);
        }
        finally
        {
            FileLock.Release();
        }
    }
}
