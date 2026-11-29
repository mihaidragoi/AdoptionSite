public class FavouriteService(Db db)
    : UserPetLinkService<Favourite>(db, "AlreadyInFavourites", "NotInFavourites")
{
}
