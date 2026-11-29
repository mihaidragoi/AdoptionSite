using Microsoft.EntityFrameworkCore;
using Npgsql;

public static class DbExceptionExtensions
{
    public static bool IsUniqueViolation(this DbUpdateException ex) =>
        ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public static string DuplicateContactError(this DbUpdateException ex) =>
        ex.InnerException is PostgresException { ConstraintName: { } name }
        && name.Contains("Email", StringComparison.OrdinalIgnoreCase)
            ? "EmailTaken"
            : "PhoneTaken";
}
