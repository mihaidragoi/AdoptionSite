using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

public class PetService(Db db)
{
    public const int RecentPetsLimit = 8;
    public const int SuggestionLimit = 6;
    public const int MaxQueryLength = 100;

    public static readonly Expression<Func<Pet, PetDto>> Summary = p => new PetDto(
        p.Id,
        p.Name,
        p.BirthDate,
        p.Description,
        p.Media.Where(m => m.IsCover).Select(m => m.Url).FirstOrDefault(),
        p.Price,
        p.Type.ToString(),
        p.Breed,
        p.Sex.ToString(),
        p.Size.ToString(),
        p.ShelterDate);

    private IQueryable<Pet> Available() => db.Pets.Where(p => p.AdoptedDate == null);

    public Task<List<PetDto>> GetRecentPets() =>
        Available()
            .OrderByDescending(p => p.ShelterDate)
            .ThenByDescending(p => p.Id)
            .Take(RecentPetsLimit)
            .Select(Summary)
            .ToListAsync();

    public Task<List<PetSuggestionDto>> Suggest(string? query)
    {
        var term = CleanTerm(query);
        if (term.Length < 2)
            return Task.FromResult(new List<PetSuggestionDto>());

        return Available()
            .Where(p => p.Name.ToLower().Contains(term) || (p.Breed != null && p.Breed.ToLower().Contains(term)))
            .OrderByDescending(p => p.Name.ToLower().StartsWith(term))
            .ThenBy(p => p.Name)
            .Take(SuggestionLimit)
            .Select(p => new PetSuggestionDto(
                p.Id,
                p.Name,
                p.Breed,
                p.Type.ToString(),
                p.Media.Where(m => m.IsCover).Select(m => m.Url).FirstOrDefault(),
                p.Price))
            .ToListAsync();
    }

    public async Task<PetSearchResult> Search(PetSearchQuery query)
    {
        var pets = Available();

        var term = CleanTerm(query.Q);
        if (term.Length > 0)
        {
            pets = pets.Where(p =>
                p.Name.ToLower().Contains(term)
                || (p.Breed != null && p.Breed.ToLower().Contains(term))
                || p.Description.ToLower().Contains(term));
        }

        var counts = await CountOptions(pets);

        var types = ParseEnums<PetType>(query.Types);
        if (types.Count > 0)
            pets = pets.Where(p => types.Contains(p.Type));

        var sexes = ParseEnums<PetSex>(query.Sexes);
        if (sexes.Count > 0)
            pets = pets.Where(p => sexes.Contains(p.Sex));

        var sizes = ParseEnums<PetSize>(query.Sizes);
        if (sizes.Count > 0)
            pets = pets.Where(p => sizes.Contains(p.Size));

        var ages = ParseList(query.Ages);
        if (ages.Count > 0)
        {
            var (youngLimit, seniorLimit) = AgeLimits();
            var young = ages.Contains("young");
            var adult = ages.Contains("adult");
            var senior = ages.Contains("senior");
            pets = pets.Where(p => p.BirthDate != null && (
                (young && p.BirthDate > youngLimit)
                || (adult && p.BirthDate <= youngLimit && p.BirthDate >= seniorLimit)
                || (senior && p.BirthDate < seniorLimit)));
        }

        if (query.MinPrice is { } min)
            pets = pets.Where(p => p.Price >= min);
        if (query.MaxPrice is { } max)
            pets = pets.Where(p => p.Price <= max);

        pets = query.Sort switch
        {
            "oldest" => pets.OrderBy(p => p.ShelterDate).ThenBy(p => p.Id),
            "priceAsc" => pets.OrderBy(p => p.Price).ThenBy(p => p.Id),
            "priceDesc" => pets.OrderByDescending(p => p.Price).ThenBy(p => p.Id),
            "nameAsc" => pets.OrderBy(p => p.Name).ThenBy(p => p.Id),
            "ageAsc" => pets.OrderBy(p => p.BirthDate == null).ThenByDescending(p => p.BirthDate).ThenBy(p => p.Id),
            _ => pets.OrderByDescending(p => p.ShelterDate).ThenByDescending(p => p.Id)
        };

        var page = await pets.Select(Summary).ToPagedAsync(query.Page, query.PageSize);
        return new PetSearchResult(page.Items, page.Page, page.PageSize, page.TotalCount, counts);
    }

    public async Task<PetDetailsUser?> GetPetDetails(int petId)
    {
        var pet = await db.Pets.Include(p => p.Media).AsNoTracking().FirstOrDefaultAsync(p => p.Id == petId);
        if (pet is null)
            return null;

        return new PetDetailsUser(
            pet.Id,
            pet.Name,
            pet.Type.ToString(),
            pet.Breed,
            pet.Sex.ToString(),
            pet.Size.ToString(),
            pet.BirthDate,
            pet.ShelterDate,
            pet.Description,
            pet.IsNeutered.ToString(),
            pet.IsVaccinated.ToString(),
            pet.Price,
            pet.IsAdopted,
            pet.Media
                .OrderBy(m => m.SortOrder)
                .Select(m => new PetMediaUser(m.Url, m.Type.ToString(), m.IsCover))
                .ToList());
    }

    private static async Task<Dictionary<string, int>> CountOptions(IQueryable<Pet> pets)
    {
        var counts = new Dictionary<string, int>();

        foreach (var g in await pets.GroupBy(p => p.Type).Select(g => new { g.Key, Count = g.Count() }).ToListAsync())
            counts[$"type:{g.Key}"] = g.Count;
        foreach (var g in await pets.GroupBy(p => p.Sex).Select(g => new { g.Key, Count = g.Count() }).ToListAsync())
            counts[$"sex:{g.Key}"] = g.Count;
        foreach (var g in await pets.GroupBy(p => p.Size).Select(g => new { g.Key, Count = g.Count() }).ToListAsync())
            counts[$"size:{g.Key}"] = g.Count;

        var (youngLimit, seniorLimit) = AgeLimits();
        counts["age:young"] = await pets.CountAsync(p => p.BirthDate > youngLimit);
        counts["age:adult"] = await pets.CountAsync(p => p.BirthDate <= youngLimit && p.BirthDate >= seniorLimit);
        counts["age:senior"] = await pets.CountAsync(p => p.BirthDate < seniorLimit);

        return counts;
    }

    private static (DateOnly YoungLimit, DateOnly SeniorLimit) AgeLimits()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        return (today.AddYears(-1), today.AddYears(-7));
    }

    private static string CleanTerm(string? query)
    {
        var term = (query ?? "").Trim().ToLower();
        return term.Length > MaxQueryLength ? term[..MaxQueryLength] : term;
    }

    private static List<string> ParseList(string? value) =>
        (value ?? "")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Take(10)
            .ToList();

    private static List<T> ParseEnums<T>(string? value) where T : struct, Enum =>
        ParseList(value)
            .Select(v => Enum.TryParse<T>(v, true, out var parsed) ? parsed : (T?)null)
            .Where(v => v is not null)
            .Select(v => v!.Value)
            .Distinct()
            .ToList();
}
