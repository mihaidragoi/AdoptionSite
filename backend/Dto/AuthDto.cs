public record RegisterDto(
    string Email,
    string PhoneNumber,
    string Password,
    string FirstName,
    string LastName,
    string? TurnstileToken = null
);

public record UserDto(
    int Id,
    string Email,
    string PhoneNumber,
    string FirstName,
    string LastName,
    string Role
)
{
    public static UserDto From(User user) => new(
        user.Id,
        user.Email,
        user.PhoneNumber,
        user.FirstName,
        user.LastName,
        user.Role.ToString());
}

public record LoginDto(
    string Email,
    string Password,
    string? TurnstileToken = null
);

public record AdminUserDetailsDto(
    int Id,
    string Email,
    string PhoneNumber,
    string FirstName,
    string LastName,
    string Role,
    DateTime CreatedAt,
    int OrderCount,
    int CancelledOrderCount,
    decimal TotalSpent,
    int FavouriteCount,
    int CartCount
);
