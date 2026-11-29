using Microsoft.EntityFrameworkCore;

public abstract class UserPetLinkService<T>(Db db, string alreadyExistsError, string notFoundError)
    where T : UserPetLink, new()
{
    public Task<List<PetDto>> GetPets(int userId) =>
        db.Set<T>()
            .Where(l => l.UserId == userId)
            .OrderByDescending(l => l.AddedAt)
            .Select(l => l.Pet)
            .Select(PetService.Summary)
            .ToListAsync();

    public Task<List<int>> GetPetIds(int userId) =>
        db.Set<T>()
            .Where(l => l.UserId == userId)
            .Select(l => l.PetId)
            .ToListAsync();

    public async Task<Result<bool>> Add(int userId, int petId)
    {
        var pet = await db.Pets.FindAsync(petId);
        if (pet is null)
            return Result<bool>.Failure("PetNotFound");
        if (pet.IsAdopted)
            return Result<bool>.Failure("PetAlreadyAdopted");

        db.Set<T>().Add(new T { UserId = userId, PetId = petId });

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return Result<bool>.Failure(alreadyExistsError);
        }

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Remove(int userId, int petId)
    {
        var link = await db.Set<T>().FirstOrDefaultAsync(l => l.UserId == userId && l.PetId == petId);
        if (link is null)
            return Result<bool>.Failure(notFoundError);

        db.Set<T>().Remove(link);
        await db.SaveChangesAsync();
        return Result<bool>.Success(true);
    }
}
