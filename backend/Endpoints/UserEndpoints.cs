using System.Security.Claims;

public static class UserEndpoints
{
    public static IEndpointRouteBuilder MapUserEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/user").RequireAuthorization();

        group.MapPut("/profile", async (ClaimsPrincipal user, UpdateProfileDto dto, UserService service) =>
            (await service.UpdateProfile(user.UserId(), dto)).ToResponse());

        group.MapPut("/password", async (ClaimsPrincipal user, NewPasswordDto dto, UserService service, HttpContext ctx) =>
        {
            var result = await service.ChangePassword(user.UserId(), dto);
            if (!result.Ok)
                return Results.BadRequest(result.Error);

            await AuthCookie.SignIn(ctx, result.Value!);
            return Results.Ok();
        }).RequireRateLimiting(RateLimiting.AuthPolicy);

        group.MapPut("/profile-picture", async (
            ClaimsPrincipal user,
            IFormFile file,
            IFileStorageService storage) =>
            (await storage.UploadProfilePicture(user.UserId(), file)).ToEmptyResponse())
            .DisableAntiforgery();

        group.MapDelete("/profile-picture", (ClaimsPrincipal user, IFileStorageService storage) =>
            storage.DeleteProfilePicture(user.UserId()).ToEmptyResponse());

        group.MapGet("/profile-picture", (ClaimsPrincipal user, IFileStorageService storage) =>
        {
            var result = storage.GetProfilePicture(user.UserId());
            return result.Ok
                ? Results.File(result.Value.Stream, result.Value.ContentType)
                : Results.NotFound();
        });

        app.MapGet("/api/admin/users/{id:int}", async (int id, UserService service) =>
        {
            var details = await service.GetUserDetails(id);
            return details is null ? Results.NotFound() : Results.Ok(details);
        }).RequireAuthorization(policy => policy.RequireRole("Admin"));

        return app;
    }
}
