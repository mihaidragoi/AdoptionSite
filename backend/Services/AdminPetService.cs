using Microsoft.EntityFrameworkCore;

public class AdminPetService(Db db, PetMediaStorageService mediaStorage)
{
    public const decimal MaxPrice = 100_000m;
    public const int MaxMediaPerPet = 20;

    public async Task<PagedResult<PetAdminDto>> GetPets(string? query, int? page, int? pageSize)
    {
        var pets = db.Pets.AsNoTracking();

        var term = (query ?? "").Trim().ToLower();
        if (term.Length > 0)
        {
            if (term.Length > PetService.MaxQueryLength)
                term = term[..PetService.MaxQueryLength];
            pets = pets.Where(p => p.Name.ToLower().Contains(term) || (p.Breed != null && p.Breed.ToLower().Contains(term)));
        }

        var (p, size) = Paging.Normalize(page, pageSize);
        var total = await pets.CountAsync();
        var items = await pets
            .OrderByDescending(x => x.ShelterDate)
            .ThenByDescending(x => x.Id)
            .Skip((p - 1) * size)
            .Take(size)
            .Include(x => x.Media)
            .ToListAsync();

        return new PagedResult<PetAdminDto>(items.Select(ToAdminDto).ToList(), p, size, total);
    }

    public async Task<Result<PetAdminDto>> CreatePet(SavePetDto dto)
    {
        var pet = new Pet();
        var error = ApplyFields(pet, dto) ?? ValidateMedia(dto.Media);
        if (error is not null)
            return Result<PetAdminDto>.Failure(error);

        SyncMedia(pet, dto.Media);

        db.Pets.Add(pet);
        await db.SaveChangesAsync();
        return Result<PetAdminDto>.Success(ToAdminDto(pet));
    }

    public async Task<Result<PetAdminDto>> UpdatePet(int id, SavePetDto dto)
    {
        var pet = await db.Pets.Include(p => p.Media).FirstOrDefaultAsync(p => p.Id == id);
        if (pet is null)
            return Result<PetAdminDto>.Failure("PetNotFound");

        var error = ApplyFields(pet, dto) ?? ValidateMedia(dto.Media);
        if (error is not null)
            return Result<PetAdminDto>.Failure(error);

        var removed = SyncMedia(pet, dto.Media);

        await db.SaveChangesAsync();
        foreach (var url in removed)
            mediaStorage.DeleteIfLocal(url);

        return Result<PetAdminDto>.Success(ToAdminDto(pet));
    }

    public async Task<Result<bool>> DeletePet(int id)
    {
        var pet = await db.Pets.Include(p => p.Media).FirstOrDefaultAsync(p => p.Id == id);
        if (pet is null)
            return Result<bool>.Failure("PetNotFound");

        if (await db.OrderItems.AnyAsync(i => i.PetId == id))
            return Result<bool>.Failure("PetHasOrders");

        var urls = pet.Media.Select(m => m.Url).ToList();

        db.Pets.Remove(pet);
        await db.SaveChangesAsync();

        foreach (var url in urls)
            mediaStorage.DeleteIfLocal(url);

        return Result<bool>.Success(true);
    }

    private static string? ValidateMedia(List<SavePetMediaDto>? media)
    {
        if (media is null || media.Count == 0)
            return "MediaRequired";
        if (media.Count > MaxMediaPerPet)
            return "TooManyMedia";

        foreach (var m in media)
        {
            if (m is null || !Enum.TryParse<MediaType>(m.Type, true, out _))
                return "BadPetData";
            if (!PetMediaStorageService.IsAllowedUrl(m.Url))
                return "BadMediaUrl";
        }

        if (media.Select(m => m.Url.Trim()).Distinct().Count() != media.Count)
            return "BadPetData";

        var covers = media.Where(m => m.IsCover).ToList();
        if (covers.Count != 1)
            return "CoverRequired";
        if (!string.Equals(covers[0].Type, nameof(MediaType.Image), StringComparison.OrdinalIgnoreCase))
            return "CoverMustBeImage";

        return null;
    }

    private List<string> SyncMedia(Pet pet, List<SavePetMediaDto> media)
    {
        var wanted = media.Select(m => m.Url.Trim()).ToHashSet();
        var removed = pet.Media.Where(m => !wanted.Contains(m.Url)).ToList();

        foreach (var m in removed)
        {
            pet.Media.Remove(m);
            db.PetMedia.Remove(m);
        }

        for (var i = 0; i < media.Count; i++)
        {
            var dto = media[i];
            var url = dto.Url.Trim();

            var existing = pet.Media.FirstOrDefault(m => m.Url == url);
            if (existing is null)
            {
                existing = new PetMedia { Url = url };
                pet.Media.Add(existing);
            }

            existing.Type = Enum.Parse<MediaType>(dto.Type, true);
            existing.IsCover = dto.IsCover;
            existing.SortOrder = i;
        }

        return removed.Select(m => m.Url).ToList();
    }

    private static string? ApplyFields(Pet pet, SavePetDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Name.Trim().Length > 100)
            return "BadPetData";

        if (dto.Breed is not null && dto.Breed.Trim().Length > 100)
            return "BadPetData";

        if (dto.Description is not null && dto.Description.Trim().Length > 2000)
            return "BadPetData";

        if (dto.Price < 0 || dto.Price > MaxPrice)
            return "BadPrice";

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (dto.BirthDate > today || dto.ShelterDate > today || dto.AdoptedDate > today
            || dto.BirthDate > dto.ShelterDate || dto.AdoptedDate < dto.ShelterDate)
            return "BadDates";

        if (!Enum.TryParse<PetType>(dto.Type, true, out var type)
            || !Enum.TryParse<PetSex>(dto.Sex, true, out var sex)
            || !Enum.TryParse<PetSize>(dto.Size, true, out var size)
            || !Enum.TryParse<HealthStatus>(dto.IsNeutered, true, out var neutered)
            || !Enum.TryParse<HealthStatus>(dto.IsVaccinated, true, out var vaccinated))
            return "BadPetData";

        pet.Name = dto.Name.Trim();
        pet.Type = type;
        pet.Breed = string.IsNullOrWhiteSpace(dto.Breed) ? null : dto.Breed.Trim();
        pet.Sex = sex;
        pet.Size = size;
        pet.BirthDate = dto.BirthDate;
        pet.ShelterDate = dto.ShelterDate;
        pet.AdoptedDate = dto.AdoptedDate;
        pet.Description = dto.Description?.Trim() ?? "";
        pet.IsNeutered = neutered;
        pet.IsVaccinated = vaccinated;
        pet.Price = Math.Round(dto.Price, 2);
        return null;
    }

    private static PetAdminDto ToAdminDto(Pet p) => new(
        p.Id,
        p.Name,
        p.Type.ToString(),
        p.Breed,
        p.Sex.ToString(),
        p.Size.ToString(),
        p.BirthDate,
        p.ShelterDate,
        p.AdoptedDate,
        p.Description,
        p.IsNeutered.ToString(),
        p.IsVaccinated.ToString(),
        p.IsAdopted,
        p.Price,
        p.Media
            .OrderBy(m => m.SortOrder)
            .Select(m => new PetMediaAdminDto(m.Id, m.Url, m.Type.ToString(), m.IsCover, m.SortOrder))
            .ToList());
}
