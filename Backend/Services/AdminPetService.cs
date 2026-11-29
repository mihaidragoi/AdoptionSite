using Microsoft.EntityFrameworkCore;

public class AdminPetService(Db db)
{
    public async Task<Result<List<PetAdminDto>>> GetAllPets()
    {
        var pets = await db.Pets
            .Include(p => p.Media)
            .OrderByDescending(p => p.ShelterDate)
            .AsNoTracking()
            .ToListAsync();

        return Result<List<PetAdminDto>>.Success(pets.Select(ToAdminDto).ToList());
    }

    public async Task<Result<PetAdminDto>> CreatePet(SavePetDto dto)
    {
        var pet = new Pet();
        var error = ApplyFields(pet, dto);
        if (error is not null)
            return Result<PetAdminDto>.Failure(error);

        if (!string.IsNullOrWhiteSpace(dto.ImageUrl))
        {
            pet.Media.Add(new PetMedia
            {
                Url = dto.ImageUrl.Trim(),
                Type = MediaType.Image,
                IsCover = true,
                SortOrder = 0
            });
        }

        await db.Pets.AddAsync(pet);
        await db.SaveChangesAsync();
        return Result<PetAdminDto>.Success(ToAdminDto(pet));
    }

    public async Task<Result<PetAdminDto>> UpdatePet(int id, SavePetDto dto)
    {
        var pet = await db.Pets
            .Include(p => p.Media)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (pet is null)
            return Result<PetAdminDto>.Failure("PetNotFound");

        var error = ApplyFields(pet, dto);
        if (error is not null)
            return Result<PetAdminDto>.Failure(error);

        var cover = pet.Media.FirstOrDefault(m => m.IsCover);
        var newUrl = dto.ImageUrl?.Trim();

        if (!string.IsNullOrWhiteSpace(newUrl))
        {
            if (cover is not null)
                cover.Url = newUrl;
            else
                pet.Media.Add(new PetMedia { Url = newUrl, Type = MediaType.Image, IsCover = true, SortOrder = 0 });
        }
        else if (cover is not null)
        {
            db.PetMedia.Remove(cover);
        }

        await db.SaveChangesAsync();
        return Result<PetAdminDto>.Success(ToAdminDto(pet));
    }

    public async Task<Result<bool>> DeletePet(int id)
    {
        var pet = await db.Pets.FindAsync(id);
        if (pet is null)
            return Result<bool>.Failure("PetNotFound");

        db.Pets.Remove(pet);
        await db.SaveChangesAsync();
        return Result<bool>.Success(true);
    }

    private static string? ApplyFields(Pet pet, SavePetDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Name.Trim().Length > 100)
            return "BadPetData";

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
        p.Media
            .OrderBy(m => m.SortOrder)
            .Select(m => new PetMediaAdminDto(m.Id, m.Url, m.Type.ToString(), m.IsCover, m.SortOrder))
            .ToList()
    );
}
