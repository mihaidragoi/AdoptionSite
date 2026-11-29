using Microsoft.EntityFrameworkCore;

public class OrderService(Db db)
{
    public async Task<List<OrderDto>> GetUserOrders(int userId)
    {
        return await db.Orders
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new OrderDto(
                o.Id,
                o.CreatedAt,
                o.Status.ToString(),
                o.TotalAmount,
                o.Items.Select(i => new OrderItemDto(
                    i.PetId,
                    i.Pet.Name,
                    i.Pet.Media
                        .Where(m => m.IsCover)
                        .Select(m => m.Url)
                        .FirstOrDefault(),
                    i.UnitPrice
                )).ToList()
            ))
            .ToListAsync();
    }

    public async Task<List<AdminOrderDto>> GetAllOrders()
    {
        return await db.Orders
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new AdminOrderDto(
                o.Id,
                o.CreatedAt,
                o.Status.ToString(),
                o.TotalAmount,
                o.User.FirstName + " " + o.User.LastName,
                o.User.Email,
                o.Items.Select(i => new OrderItemDto(
                    i.PetId,
                    i.Pet.Name,
                    i.Pet.Media
                        .Where(m => m.IsCover)
                        .Select(m => m.Url)
                        .FirstOrDefault(),
                    i.UnitPrice
                )).ToList()
            ))
            .ToListAsync();
    }
}
