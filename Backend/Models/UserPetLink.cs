// Clasa de baza abstracta pentru legaturile User <-> Pet (Favourite si CartItem).
// Ambele entitati au exact aceleasi campuri, asa ca le mostenesc de aici.
public abstract class UserPetLink
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int PetId { get; set; }
    public Pet Pet { get; set; } = null!;

    public DateTime AddedAt { get; set; } = DateTime.UtcNow;
}
