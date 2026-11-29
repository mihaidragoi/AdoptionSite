using System.Collections.Concurrent;
using System.Security.Cryptography;

// Serviciu CAPTCHA generat pe server (imagine SVG cu 5 caractere, valabil 5 minute, unica folosire).
public class CaptchaService
{
    private const string Chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(5);

    private readonly ConcurrentDictionary<string, (string Code, DateTime ExpiresAt)> _store = new();

    public CaptchaChallengeDto Generate()
    {
        CleanupExpired();

        var code = new string(Enumerable.Range(0, 5)
            .Select(_ => Chars[RandomNumberGenerator.GetInt32(Chars.Length)])
            .ToArray());

        var id = Guid.NewGuid().ToString("N");
        _store[id] = (code, DateTime.UtcNow.Add(Lifetime));

        return new CaptchaChallengeDto(id, BuildSvg(code));
    }

    public bool Verify(string? id, string? answer)
    {
        if (string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(answer))
            return false;

        if (!_store.TryRemove(id, out var entry))
            return false;

        if (DateTime.UtcNow > entry.ExpiresAt)
            return false;

        return string.Equals(entry.Code, answer.Trim(), StringComparison.OrdinalIgnoreCase);
    }

    private void CleanupExpired()
    {
        var now = DateTime.UtcNow;
        foreach (var pair in _store)
        {
            if (now > pair.Value.ExpiresAt)
                _store.TryRemove(pair.Key, out _);
        }
    }

    private static string BuildSvg(string code)
    {
        var letters = string.Concat(code.Select((ch, i) =>
        {
            var x = 22 + i * 28;
            var y = 32 + RandomNumberGenerator.GetInt32(-5, 6);
            var rot = RandomNumberGenerator.GetInt32(-18, 19);
            return $"<text x='{x}' y='{y}' font-family='monospace' font-size='26' font-weight='bold' fill='#1c3738' transform='rotate({rot} {x} {y})'>{ch}</text>";
        }));

        var y1 = RandomNumberGenerator.GetInt32(10, 42);
        var y2 = RandomNumberGenerator.GetInt32(10, 42);
        var y3 = RandomNumberGenerator.GetInt32(10, 42);
        var y4 = RandomNumberGenerator.GetInt32(10, 42);

        return $"<svg xmlns='http://www.w3.org/2000/svg' width='170' height='48' viewBox='0 0 170 48'>"
             + "<rect width='170' height='48' rx='8' fill='#e8f3f1'/>"
             + $"<line x1='8' y1='{y1}' x2='162' y2='{y2}' stroke='#8baaad' stroke-width='1.5'/>"
             + $"<line x1='8' y1='{y3}' x2='162' y2='{y4}' stroke='#8baaad' stroke-width='1.5'/>"
             + letters
             + "</svg>";
    }
}

public record CaptchaChallengeDto(string Id, string Svg);
