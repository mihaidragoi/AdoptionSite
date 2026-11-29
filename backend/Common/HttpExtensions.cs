using System.Security.Claims;

public static class HttpExtensions
{
    public static int UserId(this ClaimsPrincipal user) =>
        int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public static IResult ToResponse<T>(this Result<T> result) =>
        result.Ok ? Results.Ok(result.Value) : Results.BadRequest(result.Error);

    public static IResult ToEmptyResponse<T>(this Result<T> result) =>
        result.Ok ? Results.Ok() : Results.BadRequest(result.Error);
}
