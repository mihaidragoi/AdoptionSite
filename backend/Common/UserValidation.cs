using System.Net.Mail;
using System.Text;
using System.Text.RegularExpressions;

public static class UserValidation
{
    public const int MinPasswordLength = 8;
    public const int MaxPasswordBytes = 72;

    private static readonly Regex PhonePattern = new(@"^\+[1-9]\d{7,14}$");

    public static string NormalizeEmail(string? email) => (email ?? "").Trim().ToLowerInvariant();

    public static bool IsValidEmail(string email) =>
        email.Length <= 254 && MailAddress.TryCreate(email, out _);

    public static bool IsValidPhone(string? phone) => phone is not null && PhonePattern.IsMatch(phone);

    public static bool IsValidPassword(string? password) =>
        password is not null
        && password.Length >= MinPasswordLength
        && Encoding.UTF8.GetByteCount(password) <= MaxPasswordBytes;

    public static bool HasName(string? firstName, string? lastName) =>
        !string.IsNullOrWhiteSpace(firstName) && !string.IsNullOrWhiteSpace(lastName)
        && firstName.Trim().Length <= 100 && lastName.Trim().Length <= 100;
}
