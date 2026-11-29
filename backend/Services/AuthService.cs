using Microsoft.EntityFrameworkCore;

public class AuthService(Db db)
{
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString());

    public async Task<Result<UserDto>> RegisterUser(RegisterDto dto)
    {
        var email = UserValidation.NormalizeEmail(dto.Email);

        if (!UserValidation.IsValidEmail(email))
            return Result<UserDto>.Failure("BadEmail");

        if (!UserValidation.IsValidPhone(dto.PhoneNumber))
            return Result<UserDto>.Failure("BadPhone");

        if (!UserValidation.IsValidPassword(dto.Password))
            return Result<UserDto>.Failure("BadPassword");

        if (!UserValidation.HasName(dto.FirstName, dto.LastName))
            return Result<UserDto>.Failure("BadName");

        if (await db.Users.AnyAsync(u => u.Email == email))
            return Result<UserDto>.Failure("EmailTaken");

        if (await db.Users.AnyAsync(u => u.PhoneNumber == dto.PhoneNumber))
            return Result<UserDto>.Failure("PhoneTaken");

        var user = new User
        {
            Email = email,
            PhoneNumber = dto.PhoneNumber,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim()
        };

        try
        {
            db.Users.Add(user);
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return Result<UserDto>.Failure(ex.DuplicateContactError());
        }

        return Result<UserDto>.Success(UserDto.From(user));
    }

    public async Task<Result<User>> LoginUser(LoginDto dto)
    {
        if (string.IsNullOrEmpty(dto.Email) || string.IsNullOrEmpty(dto.Password) || dto.Password.Length > 200)
            return Result<User>.Failure("InvalidCredentials");

        var email = UserValidation.NormalizeEmail(dto.Email);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

        var passwordOk = BCrypt.Net.BCrypt.Verify(dto.Password, user?.PasswordHash ?? DummyHash);
        if (user is null || !passwordOk)
            return Result<User>.Failure("InvalidCredentials");

        return Result<User>.Success(user);
    }
}
