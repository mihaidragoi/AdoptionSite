using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;

public static class AuthCookie
{
    public const string Scheme = "Cookies";
    public const string StampClaim = "stamp";

    public static string Stamp(string passwordHash) =>
        passwordHash.Length > 16 ? passwordHash[^16..] : passwordHash;

    public static Task SignIn(HttpContext ctx, User user)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim(StampClaim, Stamp(user.PasswordHash))
        };

        return ctx.SignInAsync(Scheme, new ClaimsPrincipal(new ClaimsIdentity(claims, Scheme)));
    }

    public static Task SignOut(HttpContext ctx) => ctx.SignOutAsync(Scheme);
}
