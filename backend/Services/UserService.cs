using Microsoft.EntityFrameworkCore;

public class UserService(Db db)
{
    public async Task<Result<UserDto>> UpdateProfile(int userId, UpdateProfileDto dto)
    {
        var user = await db.Users.FindAsync(userId);
        if (user is null)
            return Result<UserDto>.Failure("UserNotFound");

        var email = UserValidation.NormalizeEmail(dto.Email);

        if (!UserValidation.IsValidEmail(email))
            return Result<UserDto>.Failure("BadEmail");

        if (!UserValidation.IsValidPhone(dto.PhoneNumber))
            return Result<UserDto>.Failure("BadPhone");

        if (!UserValidation.HasName(dto.FirstName, dto.LastName))
            return Result<UserDto>.Failure("BadName");

        if (await db.Users.AnyAsync(u => u.Email == email && u.Id != userId))
            return Result<UserDto>.Failure("EmailTaken");

        if (await db.Users.AnyAsync(u => u.PhoneNumber == dto.PhoneNumber && u.Id != userId))
            return Result<UserDto>.Failure("PhoneTaken");

        user.Email = email;
        user.PhoneNumber = dto.PhoneNumber;
        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName.Trim();

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return Result<UserDto>.Failure(ex.DuplicateContactError());
        }

        return Result<UserDto>.Success(UserDto.From(user));
    }

    public async Task<Result<User>> ChangePassword(int userId, NewPasswordDto dto)
    {
        var user = await db.Users.FindAsync(userId);
        if (user is null)
            return Result<User>.Failure("UserNotFound");

        if (string.IsNullOrEmpty(dto.CurrentPassword) || dto.CurrentPassword.Length > 200
            || !BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            return Result<User>.Failure("WrongPassword");

        if (!UserValidation.IsValidPassword(dto.NewPassword))
            return Result<User>.Failure("BadPassword");

        if (dto.NewPassword == dto.CurrentPassword)
            return Result<User>.Failure("SamePassword");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        await db.SaveChangesAsync();
        return Result<User>.Success(user);
    }

    public async Task<AdminUserDetailsDto?> GetUserDetails(int userId) =>
        await db.Users
            .Where(u => u.Id == userId)
            .Select(u => new AdminUserDetailsDto(
                u.Id,
                u.Email,
                u.PhoneNumber,
                u.FirstName,
                u.LastName,
                u.Role.ToString(),
                u.CreatedAt,
                db.Orders.Count(o => o.UserId == u.Id),
                db.Orders.Count(o => o.UserId == u.Id && o.Status == OrderStatus.Cancelled),
                db.Orders.Where(o => o.UserId == u.Id && o.Status == OrderStatus.Paid).Sum(o => (decimal?)o.TotalAmount) ?? 0,
                db.Favourites.Count(f => f.UserId == u.Id),
                db.CartItems.Count(c => c.UserId == u.Id)))
            .FirstOrDefaultAsync();
}
