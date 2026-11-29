using Microsoft.AspNetCore.Antiforgery;

// Protectie CSRF (Cross-Site Request Forgery).
// Pentru orice cerere care modifica date (POST, PUT, DELETE) pe /api, verificam
// cookie-ul de antiforgery + header-ul X-CSRF-TOKEN.
public class CsrfMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, IAntiforgery antiforgery)
    {
        if (ChangesData(context.Request))
        {
            try
            {
                await antiforgery.ValidateRequestAsync(context);
            }
            catch (AntiforgeryValidationException)
            {
                context.Response.StatusCode = StatusCodes.Status400BadRequest;
                await context.Response.WriteAsJsonAsync("InvalidCsrfToken");
                return;
            }
        }

        await next(context);
    }

    private static bool ChangesData(HttpRequest request) =>
        request.Path.StartsWithSegments("/api")
        && !HttpMethods.IsGet(request.Method)
        && !HttpMethods.IsHead(request.Method)
        && !HttpMethods.IsOptions(request.Method);
}
