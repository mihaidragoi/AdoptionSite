using System.Text.Json;

public class TurnstileService(HttpClient http, IConfiguration config)
{
    private const string VerifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    private const int MaxTokenLength = 2048;

    public async Task<bool> Verify(string? token, string? remoteIp)
    {
        var secret = config["Turnstile:SecretKey"];
        if (string.IsNullOrWhiteSpace(secret) || string.IsNullOrWhiteSpace(token) || token.Length > MaxTokenLength)
            return false;

        var form = new Dictionary<string, string>
        {
            ["secret"] = secret,
            ["response"] = token
        };
        if (!string.IsNullOrWhiteSpace(remoteIp))
            form["remoteip"] = remoteIp;

        try
        {
            using var res = await http.PostAsync(VerifyUrl, new FormUrlEncodedContent(form));
            if (!res.IsSuccessStatusCode)
                return false;

            var result = await res.Content.ReadFromJsonAsync<TurnstileResponse>();
            return result?.Success == true;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            return false;
        }
    }

    private record TurnstileResponse(bool Success);
}
