public class CartService(Db db) : UserPetLinkService<CartItem>(db, "AlreadyInCart", "NotInCart")
{
}
