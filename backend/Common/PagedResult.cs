using Microsoft.EntityFrameworkCore;

public record PagedResult<T>(List<T> Items, int Page, int PageSize, int TotalCount);

public static class Paging
{
    public const int DefaultPageSize = 12;
    public const int MaxPageSize = 50;
    public const int MaxPage = 100_000;

    public static (int Page, int PageSize) Normalize(int? page, int? pageSize) =>
        (Math.Clamp(page ?? 1, 1, MaxPage), Math.Clamp(pageSize ?? DefaultPageSize, 1, MaxPageSize));

    public static async Task<PagedResult<T>> ToPagedAsync<T>(this IQueryable<T> query, int? page, int? pageSize)
    {
        var (p, size) = Normalize(page, pageSize);
        var total = await query.CountAsync();
        var items = await query.Skip((p - 1) * size).Take(size).ToListAsync();
        return new PagedResult<T>(items, p, size, total);
    }
}
